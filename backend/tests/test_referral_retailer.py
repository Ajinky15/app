"""BuyHive iteration 2 tests: Referral + Retailer endpoints."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://local-bulk-buy-1.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


def _make_user(s, tag):
    ident = f"TEST_{tag}_{int(time.time()*1000)}@buyhive.app"
    r = s.post(f"{API}/auth/verify-otp", json={"identifier": ident, "code": "123456"})
    assert r.status_code == 200
    return r.json()["user"]


# ---------- Referral ----------
class TestReferral:
    def test_new_user_has_referral_fields(self, s):
        u = _make_user(s, "ref_new")
        assert u.get("role") == "buyer"
        assert isinstance(u.get("referral_code"), str) and len(u["referral_code"]) == 6
        assert u.get("credits") == 0
        assert u.get("referred_by") is None

    def test_apply_referral_success(self, s):
        referrer = _make_user(s, "ref_A")
        referee = _make_user(s, "ref_B")
        r = s.post(f"{API}/users/{referee['id']}/apply-referral",
                   json={"code": referrer["referral_code"]})
        assert r.status_code == 200, r.text
        assert r.json().get("credits_earned") == 100
        # verify both users credits updated
        ru = s.get(f"{API}/users/{referrer['id']}").json()
        re_ = s.get(f"{API}/users/{referee['id']}").json()
        assert ru["credits"] == 100
        assert re_["credits"] == 100
        assert re_["referred_by"] == referrer["id"]

    def test_apply_invalid_code(self, s):
        u = _make_user(s, "ref_inv")
        r = s.post(f"{API}/users/{u['id']}/apply-referral", json={"code": "ZZZZZZ"})
        assert r.status_code == 404

    def test_self_referral(self, s):
        u = _make_user(s, "ref_self")
        r = s.post(f"{API}/users/{u['id']}/apply-referral",
                   json={"code": u["referral_code"]})
        assert r.status_code == 400

    def test_double_apply(self, s):
        a = _make_user(s, "ref_dbl_a")
        b = _make_user(s, "ref_dbl_b")
        r1 = s.post(f"{API}/users/{b['id']}/apply-referral",
                    json={"code": a["referral_code"]})
        assert r1.status_code == 200
        r2 = s.post(f"{API}/users/{b['id']}/apply-referral",
                    json={"code": a["referral_code"]})
        assert r2.status_code == 400

    def test_get_referrals(self, s):
        a = _make_user(s, "ref_get_a")
        b = _make_user(s, "ref_get_b")
        s.post(f"{API}/users/{b['id']}/apply-referral",
               json={"code": a["referral_code"]})
        r = s.get(f"{API}/users/{a['id']}/referrals")
        assert r.status_code == 200
        d = r.json()
        assert d["referral_code"] == a["referral_code"]
        assert d["credits"] == 100
        assert d["total_referrals"] == 1
        assert len(d["referrals"]) == 1
        assert d["referrals"][0]["id"] == b["id"]


# ---------- Retailer ----------
@pytest.fixture(scope="module")
def retailer_ctx():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    u = _make_user(sess, "retailer_owner")
    reg = sess.post(f"{API}/retailers/register", json={
        "user_id": u["id"], "name": "TEST_Store", "category": "electronics",
        "address": "123 Test St, Bengaluru"
    })
    assert reg.status_code == 200, reg.text
    retailer = reg.json()
    return {"s": sess, "user": u, "retailer": retailer}


class TestRetailer:
    def test_register_retailer(self, retailer_ctx):
        r = retailer_ctx["retailer"]
        assert r["name"] == "TEST_Store"
        assert r["category"] == "electronics"
        assert r["owner_id"] == retailer_ctx["user"]["id"]
        assert r["id"].startswith("r_")
        # user role updated
        u = retailer_ctx["s"].get(f"{API}/users/{retailer_ctx['user']['id']}").json()
        assert u["role"] == "retailer"
        assert u["retailer_id"] == r["id"]

    def test_register_idempotent(self, retailer_ctx):
        s = retailer_ctx["s"]
        r = s.post(f"{API}/retailers/register", json={
            "user_id": retailer_ctx["user"]["id"], "name": "SHOULD_NOT_CHANGE",
            "category": "fashion", "address": "irrelevant"
        })
        assert r.status_code == 200
        assert r.json()["id"] == retailer_ctx["retailer"]["id"]
        assert r.json()["name"] == "TEST_Store"

    def test_get_mine(self, retailer_ctx):
        s = retailer_ctx["s"]
        r = s.get(f"{API}/retailers/mine",
                  params={"user_id": retailer_ctx["user"]["id"]})
        assert r.status_code == 200
        assert r.json()["id"] == retailer_ctx["retailer"]["id"]

    def test_get_mine_empty(self, s):
        u = _make_user(s, "no_retailer")
        r = s.get(f"{API}/retailers/mine", params={"user_id": u["id"]})
        assert r.status_code == 200
        assert r.json() == {}

    def test_add_and_list_products(self, retailer_ctx):
        s = retailer_ctx["s"]
        rid = retailer_ctx["retailer"]["id"]
        payload = {
            "name": "TEST_Widget", "brand": "TestBrand", "category": "electronics",
            "market_price": 1000, "club_price": 800,
            "image": "https://example.com/w.jpg",
            "description": "Great widget", "specs": ["A", "B"]
        }
        r = s.post(f"{API}/retailers/{rid}/products", json=payload)
        assert r.status_code == 200, r.text
        p = r.json()
        assert p["retailer_id"] == rid
        assert p["name"] == "TEST_Widget"
        pid = p["id"]
        # list
        lst = s.get(f"{API}/retailers/{rid}/products")
        assert lst.status_code == 200
        ids = [x["id"] for x in lst.json()]
        assert pid in ids

    def test_delete_product(self, retailer_ctx):
        s = retailer_ctx["s"]
        rid = retailer_ctx["retailer"]["id"]
        # create one
        p = s.post(f"{API}/retailers/{rid}/products", json={
            "name": "TEST_Del", "brand": "X", "category": "electronics",
            "market_price": 100, "club_price": 90, "image": "https://x/y.jpg"
        }).json()
        pid = p["id"]
        d = s.delete(f"{API}/retailers/{rid}/products/{pid}")
        assert d.status_code == 200
        # verify gone
        lst = s.get(f"{API}/retailers/{rid}/products").json()
        assert pid not in [x["id"] for x in lst]

    def test_analytics(self, retailer_ctx):
        s = retailer_ctx["s"]
        rid = retailer_ctx["retailer"]["id"]
        r = s.get(f"{API}/retailers/{rid}/analytics")
        assert r.status_code == 200
        d = r.json()
        assert "total_products" in d
        assert "active_clubs" in d
        assert "total_interested_buyers" in d
        assert "estimated_revenue" in d
        assert isinstance(d["top_categories"], list)
        if d["top_categories"]:
            assert "category" in d["top_categories"][0]
            assert "demand" in d["top_categories"][0]

    def test_analytics_404(self, s):
        r = s.get(f"{API}/retailers/nonexistent/analytics")
        assert r.status_code == 404
