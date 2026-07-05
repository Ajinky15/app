"""BuyHive backend API tests (pytest)."""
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


# ---------- Health ----------
def test_health(s):
    r = s.get(f"{API}/")
    assert r.status_code == 200
    assert "BuyHive API online" in r.json().get("message", "")


# ---------- Auth ----------
def test_send_otp(s):
    r = s.post(f"{API}/auth/send-otp", json={"identifier": "+919999999999", "method": "mobile"})
    assert r.status_code == 200
    data = r.json()
    assert data.get("ok") is True


def test_verify_otp_wrong_code(s):
    r = s.post(f"{API}/auth/verify-otp", json={"identifier": "+919999999999", "code": "000000"})
    assert r.status_code == 401


@pytest.fixture(scope="session")
def test_user(s):
    ident = f"TEST_{int(time.time())}@buyhive.app"
    r = s.post(f"{API}/auth/verify-otp", json={"identifier": ident, "code": "123456"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data.get("ok") is True
    assert "user" in data and "token" in data
    assert data["user"]["identifier"] == ident
    assert data["token"].startswith("mock_")
    return data["user"]


def test_verify_otp_creates_user(test_user, s):
    # persistence check
    r = s.get(f"{API}/users/{test_user['id']}")
    assert r.status_code == 200
    assert r.json()["id"] == test_user["id"]


# ---------- Categories ----------
def test_categories(s):
    r = s.get(f"{API}/categories")
    assert r.status_code == 200
    cats = r.json()
    assert isinstance(cats, list)
    assert len(cats) == 15
    sample = cats[0]
    assert "icon" in sample and "color" in sample and "id" in sample and "name" in sample


# ---------- Products ----------
def test_products_all(s):
    r = s.get(f"{API}/products")
    assert r.status_code == 200
    ps = r.json()
    assert isinstance(ps, list) and len(ps) > 0
    assert {"id", "name", "market_price", "club_price", "category"}.issubset(ps[0].keys())


def test_products_filter_gadgets(s):
    r = s.get(f"{API}/products", params={"category": "gadgets"})
    assert r.status_code == 200
    ps = r.json()
    assert len(ps) >= 1
    for p in ps:
        assert p["category"] == "gadgets"


def test_product_detail(s):
    r = s.get(f"{API}/products/p1")
    assert r.status_code == 200
    d = r.json()
    assert d["product"]["id"] == "p1"
    assert isinstance(d["retailers"], list)
    assert d["club"] is None or d["club"]["product_id"] == "p1"


def test_product_detail_404(s):
    r = s.get(f"{API}/products/nonexistent")
    assert r.status_code == 404


# ---------- Clubs ----------
def test_clubs_list(s):
    r = s.get(f"{API}/clubs")
    assert r.status_code == 200
    cs = r.json()
    assert isinstance(cs, list) and len(cs) >= 1
    assert cs[0].get("product") is not None
    assert "buyers_joined" in cs[0]


def test_clubs_trending(s):
    r = s.get(f"{API}/clubs", params={"trending": "true"})
    assert r.status_code == 200
    cs = r.json()
    for c in cs:
        assert c["trending"] is True


def test_club_detail(s):
    r = s.get(f"{API}/clubs/c1")
    assert r.status_code == 200
    c = r.json()
    assert c["id"] == "c1"
    assert c.get("product") is not None
    assert isinstance(c.get("members"), list)


def test_join_club(test_user, s):
    r = s.post(f"{API}/clubs/c4/join", json={"user_id": test_user["id"]})
    assert r.status_code == 200
    data = r.json()
    assert data["ok"] is True
    # verify persisted
    r2 = s.get(f"{API}/clubs/c4")
    assert r2.status_code == 200
    club = r2.json()
    member_ids = [m["user_id"] for m in club["members"]]
    assert test_user["id"] in member_ids
    assert club["buyers_joined"] == len(club["members"])


def test_join_club_idempotent(test_user, s):
    r = s.post(f"{API}/clubs/c4/join", json={"user_id": test_user["id"]})
    assert r.status_code == 200
    assert r.json().get("already_joined") is True


# ---------- Chat ----------
def test_get_messages(s):
    r = s.get(f"{API}/clubs/c1/messages")
    assert r.status_code == 200
    msgs = r.json()
    assert isinstance(msgs, list) and len(msgs) >= 3


def test_post_message(test_user, s):
    text = f"TEST_msg_{int(time.time())}"
    r = s.post(f"{API}/clubs/c1/messages", json={"user_id": test_user["id"], "text": text})
    assert r.status_code == 200
    m = r.json()
    assert m["text"] == text
    assert m["user_id"] == test_user["id"]
    # verify in GET
    r2 = s.get(f"{API}/clubs/c1/messages")
    texts = [x["text"] for x in r2.json()]
    assert text in texts


# ---------- Map ----------
def test_map_entities(s):
    r = s.get(f"{API}/map/entities", params={"lat": 12.9716, "lng": 77.5946, "radius_km": 5})
    assert r.status_code == 200
    d = r.json()
    assert "buyers" in d and "retailers" in d and "clubs" in d and "center" in d
    assert len(d["buyers"]) == 12
    assert d["center"]["lat"] == 12.9716
    assert d["radius_km"] == 5


# ---------- AI endpoints ----------
def test_ai_product_summary(s):
    r = s.post(f"{API}/ai/product-summary", json={"product_name": "Apex Pro Smartwatch", "reviews": []})
    assert r.status_code == 200
    d = r.json()
    assert "pros" in d and isinstance(d["pros"], list) and len(d["pros"]) >= 1
    assert "cons" in d and isinstance(d["cons"], list)
    assert "sentiment" in d


def test_ai_deal_score(s):
    r = s.post(f"{API}/ai/deal-score", json={
        "product_name": "X", "market_price": 24999, "club_price": 17499,
        "total_buyers": 8, "required_buyers": 12
    })
    assert r.status_code == 200
    d = r.json()
    assert "score" in d and isinstance(d["score"], (int, float))
    assert d["label"] in ["Excellent Deal", "Good Deal", "Fair Deal"]
    assert "savings_pct" in d


def test_ai_recommendations(s):
    r = s.post(f"{API}/ai/recommendations", json={"user_id": "u1", "location": "BLR", "interests": []})
    assert r.status_code == 200
    d = r.json()
    assert isinstance(d, list) and len(d) == 4
    assert "product" in d[0] and "reason" in d[0]


def test_ai_price_prediction(s):
    r = s.post(f"{API}/ai/price-prediction", json={"product_name": "X", "current_price": 10000, "market_price": 15000})
    assert r.status_code == 200
    d = r.json()
    assert "prediction" in d and "recommend_wait" in d
    assert isinstance(d["recommend_wait"], bool)
