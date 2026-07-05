from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import random
import math
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

app = FastAPI(title="BuyHive API")
api_router = APIRouter(prefix="/api")


# ---------- Models ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class OtpSendReq(BaseModel):
    identifier: str
    method: Literal["mobile", "email"] = "mobile"


class OtpVerifyReq(BaseModel):
    identifier: str
    code: str


class AuthUser(BaseModel):
    id: str
    identifier: str
    name: str
    avatar: str
    method: str


class LocationReq(BaseModel):
    user_id: str
    lat: float
    lng: float
    address: str
    radius_km: int


class JoinClubReq(BaseModel):
    user_id: str


class ChatMessageReq(BaseModel):
    user_id: str
    text: str


class AISummaryReq(BaseModel):
    product_name: str
    reviews: List[str] = Field(default_factory=list)


class AIDealScoreReq(BaseModel):
    product_name: str
    market_price: float
    club_price: float
    total_buyers: int
    required_buyers: int


class AIRecommendReq(BaseModel):
    user_id: Optional[str] = None
    location: Optional[str] = None
    interests: List[str] = Field(default_factory=list)


class AIPricePredReq(BaseModel):
    product_name: str
    current_price: float
    market_price: float


class RetailerRegisterReq(BaseModel):
    user_id: str
    name: str
    category: str
    address: str
    image: Optional[str] = None
    lat: Optional[float] = 12.9716
    lng: Optional[float] = 77.5946


class RetailerProductReq(BaseModel):
    name: str
    brand: str
    category: str
    market_price: float
    club_price: float
    image: str
    description: Optional[str] = ""
    specs: List[str] = Field(default_factory=list)


class ReferralApplyReq(BaseModel):
    code: str


# ---------- Seed Data ----------
CATEGORIES = [
    {"id": "electronics", "name": "Electronics", "icon": "phone-portrait", "color": "#059669"},
    {"id": "mobiles", "name": "Mobiles", "icon": "phone-portrait-outline", "color": "#10B981"},
    {"id": "fashion", "name": "Fashion", "icon": "shirt", "color": "#F59E0B"},
    {"id": "home", "name": "Home Appliances", "icon": "home", "color": "#047857"},
    {"id": "gadgets", "name": "Smart Gadgets", "icon": "watch", "color": "#059669"},
    {"id": "furniture", "name": "Furniture", "icon": "bed", "color": "#065F46"},
    {"id": "beauty", "name": "Beauty", "icon": "sparkles", "color": "#F472B6"},
    {"id": "grocery", "name": "Grocery", "icon": "basket", "color": "#10B981"},
    {"id": "health", "name": "Healthcare", "icon": "medkit", "color": "#059669"},
    {"id": "sports", "name": "Sports", "icon": "football", "color": "#047857"},
    {"id": "auto", "name": "Automotive", "icon": "car-sport", "color": "#111827"},
    {"id": "books", "name": "Books", "icon": "book", "color": "#065F46"},
    {"id": "toys", "name": "Toys", "icon": "game-controller", "color": "#F59E0B"},
    {"id": "essentials", "name": "Home Essentials", "icon": "cube", "color": "#059669"},
    {"id": "pet", "name": "Pet Supplies", "icon": "paw", "color": "#10B981"},
]

SEED_PRODUCTS = [
    {
        "id": "p1", "category": "gadgets", "name": "Apex Pro Smartwatch",
        "brand": "Apex", "market_price": 24999, "club_price": 17499,
        "image": "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800",
        "images": [
            "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800",
            "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800",
        ],
        "rating": 4.6, "reviews_count": 1284,
        "specs": ["AMOLED 1.9\" display", "GPS + Cellular", "7-day battery", "50m water resistant"],
        "description": "Premium smartwatch with health tracking, GPS, and always-on display.",
    },
    {
        "id": "p2", "category": "mobiles", "name": "Nova Ultra 5G 256GB",
        "brand": "Nova", "market_price": 74999, "club_price": 62999,
        "image": "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800",
        "images": ["https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800"],
        "rating": 4.8, "reviews_count": 3402,
        "specs": ["6.7\" LTPO OLED 120Hz", "200MP triple camera", "5000mAh", "Snapdragon 8 Gen 3"],
        "description": "Flagship smartphone with pro-grade camera and all-day battery.",
    },
    {
        "id": "p3", "category": "electronics", "name": "AirPulse Pro Earbuds",
        "brand": "AirPulse", "market_price": 12999, "club_price": 8499,
        "image": "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=800",
        "images": ["https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=800"],
        "rating": 4.5, "reviews_count": 892,
        "specs": ["Active Noise Cancellation", "36h battery with case", "Spatial audio", "IPX4"],
        "description": "True wireless earbuds with premium ANC and studio-grade sound.",
    },
    {
        "id": "p4", "category": "home", "name": "PureCool 1.5T Inverter AC",
        "brand": "PureCool", "market_price": 45999, "club_price": 36999,
        "image": "https://images.unsplash.com/photo-1631545806609-31f9f6b32a8f?w=800",
        "images": ["https://images.unsplash.com/photo-1631545806609-31f9f6b32a8f?w=800"],
        "rating": 4.4, "reviews_count": 421,
        "specs": ["5-star inverter", "PM 2.5 filter", "Wi-Fi enabled", "10-yr compressor warranty"],
        "description": "Energy-efficient inverter AC with smart cooling and app control.",
    },
    {
        "id": "p5", "category": "fashion", "name": "Aero Runner Sneakers",
        "brand": "Aero", "market_price": 6499, "club_price": 3999,
        "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
        "images": ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800"],
        "rating": 4.7, "reviews_count": 2110,
        "specs": ["Featherlight foam", "Recycled mesh upper", "Rubber outsole", "Unisex sizing"],
        "description": "Everyday runner sneakers built for comfort and long miles.",
    },
    {
        "id": "p6", "category": "furniture", "name": "Cloud Sofa 3-Seater",
        "brand": "Nordic", "market_price": 54999, "club_price": 41999,
        "image": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800",
        "images": ["https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800"],
        "rating": 4.6, "reviews_count": 318,
        "specs": ["Solid wood frame", "High-resilience foam", "Stain-resistant fabric", "10-yr warranty"],
        "description": "Modern 3-seater sofa with plush cushions and Scandinavian design.",
    },
    {
        "id": "p7", "category": "beauty", "name": "Glow Vitamin C Serum",
        "brand": "Botanica", "market_price": 2499, "club_price": 1499,
        "image": "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800",
        "images": ["https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800"],
        "rating": 4.5, "reviews_count": 1567,
        "specs": ["20% Vitamin C", "Hyaluronic acid", "Cruelty free", "30ml"],
        "description": "Brightening serum for radiant, even-toned skin.",
    },
    {
        "id": "p8", "category": "sports", "name": "FlexBell Adjustable Dumbbell 24kg",
        "brand": "FlexBell", "market_price": 15999, "club_price": 11499,
        "image": "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800",
        "images": ["https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800"],
        "rating": 4.7, "reviews_count": 640,
        "specs": ["5-24 kg adjustable", "Fast weight change", "Compact footprint", "Rubber grip"],
        "description": "Space-saving adjustable dumbbell for home workouts.",
    },
]

SEED_RETAILERS = [
    {"id": "r1", "name": "MetroMart Electronics", "category": "electronics", "rating": 4.6, "distance_km": 1.2, "lat": 12.9716, "lng": 77.5946, "image": "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600"},
    {"id": "r2", "name": "Nova Mobile Hub", "category": "mobiles", "rating": 4.4, "distance_km": 2.4, "lat": 12.9750, "lng": 77.6000, "image": "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=600"},
    {"id": "r3", "name": "Home & Beyond", "category": "furniture", "rating": 4.5, "distance_km": 3.1, "lat": 12.9680, "lng": 77.5900, "image": "https://images.unsplash.com/photo-1567016376408-0226e4d0c1ea?w=600"},
    {"id": "r4", "name": "Glow Beauty Co.", "category": "beauty", "rating": 4.8, "distance_km": 0.9, "lat": 12.9710, "lng": 77.5960, "image": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600"},
    {"id": "r5", "name": "PowerFit Sports", "category": "sports", "rating": 4.6, "distance_km": 4.2, "lat": 12.9800, "lng": 77.5850, "image": "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=600"},
]

SEED_CLUBS = [
    {"id": "c1", "product_id": "p1", "buyers_joined": 8, "required_buyers": 12, "target_discount": 30, "expires_at_hours": 22, "trending": True},
    {"id": "c2", "product_id": "p2", "buyers_joined": 14, "required_buyers": 20, "target_discount": 16, "expires_at_hours": 41, "trending": True},
    {"id": "c3", "product_id": "p3", "buyers_joined": 22, "required_buyers": 25, "target_discount": 35, "expires_at_hours": 6, "trending": True},
    {"id": "c4", "product_id": "p5", "buyers_joined": 5, "required_buyers": 15, "target_discount": 38, "expires_at_hours": 60, "trending": False},
    {"id": "c5", "product_id": "p7", "buyers_joined": 18, "required_buyers": 20, "target_discount": 40, "expires_at_hours": 12, "trending": True},
    {"id": "c6", "product_id": "p8", "buyers_joined": 4, "required_buyers": 10, "target_discount": 28, "expires_at_hours": 48, "trending": False},
]

BUYER_AVATARS = [
    "https://i.pravatar.cc/100?img=1",
    "https://i.pravatar.cc/100?img=5",
    "https://i.pravatar.cc/100?img=12",
    "https://i.pravatar.cc/100?img=15",
    "https://i.pravatar.cc/100?img=23",
    "https://i.pravatar.cc/100?img=32",
    "https://i.pravatar.cc/100?img=45",
    "https://i.pravatar.cc/100?img=52",
]

BUYER_NAMES = ["Aarav", "Priya", "Rohan", "Ananya", "Vikram", "Sneha", "Kunal", "Ishita", "Rahul", "Meera"]


@app.on_event("startup")
async def seed_db():
    if await db.categories.count_documents({}) == 0:
        await db.categories.insert_many(CATEGORIES)
    if await db.products.count_documents({}) == 0:
        await db.products.insert_many(SEED_PRODUCTS)
    if await db.retailers.count_documents({}) == 0:
        await db.retailers.insert_many(SEED_RETAILERS)
    if await db.clubs.count_documents({}) == 0:
        base = datetime.now(timezone.utc)
        docs = []
        for c in SEED_CLUBS:
            docs.append({
                **c,
                "expires_at": (base + timedelta(hours=c["expires_at_hours"])).isoformat(),
                "created_at": base.isoformat(),
                "members": [
                    {"user_id": f"seed_{i}", "name": BUYER_NAMES[i % len(BUYER_NAMES)], "avatar": BUYER_AVATARS[i % len(BUYER_AVATARS)]}
                    for i in range(c["buyers_joined"])
                ],
            })
        await db.clubs.insert_many(docs)
    if await db.chat_messages.count_documents({}) == 0:
        seed_msgs = [
            {"club_id": "c1", "user_id": "seed_0", "name": "Aarav", "avatar": BUYER_AVATARS[0], "text": "Just joined! Anyone here from Indiranagar?", "created_at": now_iso()},
            {"club_id": "c1", "user_id": "seed_1", "name": "Priya", "avatar": BUYER_AVATARS[1], "text": "Yes! I'm 2km away. This deal is fire 🔥", "created_at": now_iso()},
            {"club_id": "c1", "user_id": "seed_2", "name": "Rohan", "avatar": BUYER_AVATARS[2], "text": "4 more to unlock 30% off. Let's do it!", "created_at": now_iso()},
        ]
        await db.chat_messages.insert_many(seed_msgs)


# ---------- Helpers ----------
def clean(doc):
    if not doc:
        return doc
    doc.pop("_id", None)
    return doc


async def get_llm_chat(session_id: str, system_message: str) -> LlmChat:
    return LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model("gemini", "gemini-3-flash-preview")


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "BuyHive API online"}


# --- Auth (Mock OTP) ---
@api_router.post("/auth/send-otp")
async def send_otp(req: OtpSendReq):
    # Mock: always success. In demo, any code = 123456
    return {"ok": True, "message": f"OTP sent to {req.identifier}", "demo_code": "123456"}


@api_router.post("/auth/verify-otp")
async def verify_otp(req: OtpVerifyReq):
    if req.code != "123456":
        raise HTTPException(status_code=401, detail="Invalid OTP. Use 123456 for demo.")
    # find or create
    user = await db.users.find_one({"identifier": req.identifier}, {"_id": 0})
    if not user:
        uid = str(uuid.uuid4())
        name = req.identifier.split("@")[0] if "@" in req.identifier else f"User {req.identifier[-4:]}"
        user = {
            "id": uid,
            "identifier": req.identifier,
            "name": name.capitalize(),
            "avatar": f"https://i.pravatar.cc/200?u={uid}",
            "method": "email" if "@" in req.identifier else "mobile",
            "role": "buyer",
            "referral_code": uid[:6].upper(),
            "credits": 0,
            "referred_by": None,
            "created_at": now_iso(),
        }
        await db.users.insert_one(user.copy())
        user.pop("_id", None)
    return {"ok": True, "user": user, "token": f"mock_{user['id']}"}


# --- Categories ---
@api_router.get("/categories")
async def get_categories():
    cats = await db.categories.find({}, {"_id": 0}).to_list(100)
    return cats


# --- Products ---
@api_router.get("/products")
async def get_products(category: Optional[str] = None, q: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    products = await db.products.find(query, {"_id": 0}).to_list(200)
    return products


@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Product not found")
    # attach retailers for this category
    retailers = await db.retailers.find({"category": p["category"]}, {"_id": 0}).to_list(20)
    if not retailers:
        retailers = await db.retailers.find({}, {"_id": 0}).limit(3).to_list(3)
    club = await db.clubs.find_one({"product_id": product_id}, {"_id": 0})
    return {"product": p, "retailers": retailers, "club": club}


# --- Retailers ---
@api_router.get("/retailers")
async def get_retailers():
    return await db.retailers.find({}, {"_id": 0}).to_list(100)


# --- Clubs ---
@api_router.get("/clubs")
async def get_clubs(trending: Optional[bool] = None):
    query = {}
    if trending is not None:
        query["trending"] = trending
    clubs = await db.clubs.find(query, {"_id": 0}).to_list(100)
    # attach product info
    for c in clubs:
        p = await db.products.find_one({"id": c["product_id"]}, {"_id": 0})
        c["product"] = p
    return clubs


@api_router.get("/clubs/{club_id}")
async def get_club(club_id: str):
    c = await db.clubs.find_one({"id": club_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Club not found")
    p = await db.products.find_one({"id": c["product_id"]}, {"_id": 0})
    c["product"] = p
    return c


@api_router.post("/clubs/{club_id}/join")
async def join_club(club_id: str, req: JoinClubReq):
    c = await db.clubs.find_one({"id": club_id})
    if not c:
        raise HTTPException(404, "Club not found")
    user = await db.users.find_one({"id": req.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")
    members = c.get("members", [])
    if any(m["user_id"] == req.user_id for m in members):
        return {"ok": True, "already_joined": True}
    members.append({"user_id": user["id"], "name": user["name"], "avatar": user["avatar"]})
    await db.clubs.update_one({"id": club_id}, {"$set": {"members": members, "buyers_joined": len(members)}})
    updated = await db.clubs.find_one({"id": club_id}, {"_id": 0})
    return {"ok": True, "club": updated}


# --- Chat ---
@api_router.get("/clubs/{club_id}/messages")
async def get_messages(club_id: str):
    msgs = await db.chat_messages.find({"club_id": club_id}, {"_id": 0}).sort("created_at", 1).to_list(200)
    return msgs


@api_router.post("/clubs/{club_id}/messages")
async def post_message(club_id: str, req: ChatMessageReq):
    user = await db.users.find_one({"id": req.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")
    msg = {
        "id": str(uuid.uuid4()),
        "club_id": club_id,
        "user_id": user["id"],
        "name": user["name"],
        "avatar": user["avatar"],
        "text": req.text,
        "created_at": now_iso(),
    }
    await db.chat_messages.insert_one(msg.copy())
    msg.pop("_id", None)
    return msg


# --- Map ---
@api_router.get("/map/entities")
async def map_entities(lat: float = 12.9716, lng: float = 77.5946, radius_km: int = 5):
    retailers = await db.retailers.find({}, {"_id": 0}).to_list(50)
    clubs = await db.clubs.find({}, {"_id": 0}).to_list(50)
    # attach products to clubs
    for c in clubs:
        p = await db.products.find_one({"id": c["product_id"]}, {"_id": 0})
        c["product"] = p
    # generate synthetic buyers around location
    random.seed(int(lat * 1000) + int(lng * 1000))
    buyers = []
    for i in range(12):
        angle = random.uniform(0, 2 * math.pi)
        dist_km = random.uniform(0.3, radius_km * 0.9)
        dlat = (dist_km / 111.0) * math.cos(angle)
        dlng = (dist_km / (111.0 * math.cos(math.radians(lat)))) * math.sin(angle)
        buyers.append({
            "id": f"b{i}",
            "name": BUYER_NAMES[i % len(BUYER_NAMES)],
            "avatar": BUYER_AVATARS[i % len(BUYER_AVATARS)],
            "lat": lat + dlat,
            "lng": lng + dlng,
            "distance_km": round(dist_km, 1),
            "looking_for": SEED_PRODUCTS[i % len(SEED_PRODUCTS)]["name"],
        })
    return {"buyers": buyers, "retailers": retailers, "clubs": clubs, "center": {"lat": lat, "lng": lng}, "radius_km": radius_km}


# --- AI endpoints ---
@api_router.post("/ai/product-summary")
async def ai_product_summary(req: AISummaryReq):
    try:
        chat = await get_llm_chat(
            f"summary-{uuid.uuid4()}",
            "You are a concise product review analyst. Return JSON only.",
        )
        prompt = (
            f"Summarize reviews for '{req.product_name}'. "
            "Return strict JSON with keys: pros (array of 3 short strings), cons (array of 2 short strings), "
            "sentiment (0-100 int). Each string <= 5 words. No prose."
        )
        resp = await chat.send_message(UserMessage(text=prompt))
        text = str(resp).strip()
        # extract JSON
        import json
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end > start:
            data = json.loads(text[start:end + 1])
            return data
    except Exception as e:
        logging.warning(f"AI summary failed: {e}")
    # fallback
    return {
        "pros": ["Excellent build quality", "Great value for price", "Long battery life"],
        "cons": ["Average low-light camera", "Slightly heavy"],
        "sentiment": 84,
    }


@api_router.post("/ai/deal-score")
async def ai_deal_score(req: AIDealScoreReq):
    savings_pct = ((req.market_price - req.club_price) / req.market_price) * 100 if req.market_price else 0
    progress = (req.total_buyers / req.required_buyers) if req.required_buyers else 0
    # heuristic
    base = 5.0 + (savings_pct / 100) * 4.0 + progress * 1.0
    score = round(min(9.9, max(3.0, base)), 1)
    label = "Excellent Deal" if score >= 8.5 else "Good Deal" if score >= 7 else "Fair Deal"
    reason = f"Save ₹{int(req.market_price - req.club_price)} ({int(savings_pct)}% off market price)."
    return {"score": score, "label": label, "reason": reason, "savings_pct": round(savings_pct, 1)}


@api_router.post("/ai/recommendations")
async def ai_recommendations(req: AIRecommendReq):
    products = await db.products.find({}, {"_id": 0}).to_list(100)
    # simple ranking: shuffle deterministic
    random.seed((req.user_id or "guest") + (req.location or ""))
    ranked = sorted(products, key=lambda p: random.random())[:4]
    reasons = [
        "Trending among buyers near you",
        "Matches your recent interest",
        "Best price this week in your area",
        "Popular in your neighborhood",
    ]
    return [{"product": p, "reason": reasons[i % len(reasons)]} for i, p in enumerate(ranked)]


@api_router.post("/ai/price-prediction")
async def ai_price_prediction(req: AIPricePredReq):
    delta = ((req.market_price - req.current_price) / req.market_price) if req.market_price else 0
    if delta > 0.25:
        pred = "Prices unlikely to drop further this month. Great time to buy."
        wait = False
    elif delta > 0.10:
        pred = "Possible 3-5% dip in 2 weeks if the club fills up."
        wait = False
    else:
        pred = "Better deals expected in 3-4 weeks. Consider waiting."
        wait = True
    return {"prediction": pred, "recommend_wait": wait}


# --- Users ---
@api_router.get("/users/{user_id}")
async def get_user(user_id: str):
    u = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not u:
        raise HTTPException(404, "User not found")
    return u


@api_router.post("/users/{user_id}/location")
async def set_location(user_id: str, req: LocationReq):
    await db.users.update_one(
        {"id": user_id},
        {"$set": {
            "lat": req.lat, "lng": req.lng,
            "address": req.address, "radius_km": req.radius_km,
        }},
    )
    return {"ok": True}


# --- Referral Program ---
REFERRAL_BONUS = 100


@api_router.post("/users/{user_id}/apply-referral")
async def apply_referral(user_id: str, req: ReferralApplyReq):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")
    if user.get("referred_by"):
        raise HTTPException(400, "Referral already applied")
    if user.get("referral_code", "").upper() == req.code.upper():
        raise HTTPException(400, "Cannot refer yourself")
    referrer = await db.users.find_one({"referral_code": req.code.upper()})
    if not referrer:
        raise HTTPException(404, "Invalid referral code")
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"referred_by": referrer["id"], "credits": user.get("credits", 0) + REFERRAL_BONUS}},
    )
    await db.users.update_one(
        {"id": referrer["id"]},
        {"$inc": {"credits": REFERRAL_BONUS}},
    )
    return {"ok": True, "credits_earned": REFERRAL_BONUS}


@api_router.get("/users/{user_id}/referrals")
async def get_referrals(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")
    referred = await db.users.find(
        {"referred_by": user_id}, {"_id": 0, "id": 1, "name": 1, "avatar": 1, "created_at": 1}
    ).to_list(100)
    return {
        "referral_code": user.get("referral_code", ""),
        "credits": user.get("credits", 0),
        "total_referrals": len(referred),
        "referrals": referred,
        "bonus_per_referral": REFERRAL_BONUS,
    }


# --- Retailer ---
@api_router.post("/retailers/register")
async def register_retailer(req: RetailerRegisterReq):
    user = await db.users.find_one({"id": req.user_id})
    if not user:
        raise HTTPException(404, "User not found")
    existing = await db.retailers.find_one({"owner_id": req.user_id}, {"_id": 0})
    if existing:
        return existing
    retailer = {
        "id": f"r_{uuid.uuid4().hex[:8]}",
        "owner_id": req.user_id,
        "name": req.name,
        "category": req.category,
        "address": req.address,
        "image": req.image or "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600",
        "rating": 4.5,
        "distance_km": 1.0,
        "lat": req.lat,
        "lng": req.lng,
        "verified": False,
        "created_at": now_iso(),
    }
    await db.retailers.insert_one(retailer.copy())
    await db.users.update_one({"id": req.user_id}, {"$set": {"role": "retailer", "retailer_id": retailer["id"]}})
    retailer.pop("_id", None)
    return retailer


@api_router.get("/retailers/mine")
async def get_my_retailer(user_id: str):
    r = await db.retailers.find_one({"owner_id": user_id}, {"_id": 0})
    return r or {}


@api_router.get("/retailers/{retailer_id}/products")
async def list_retailer_products(retailer_id: str):
    products = await db.products.find({"retailer_id": retailer_id}, {"_id": 0}).to_list(200)
    return products


@api_router.post("/retailers/{retailer_id}/products")
async def add_retailer_product(retailer_id: str, req: RetailerProductReq):
    r = await db.retailers.find_one({"id": retailer_id}, {"_id": 0})
    if not r:
        raise HTTPException(404, "Retailer not found")
    p = {
        "id": f"p_{uuid.uuid4().hex[:8]}",
        "retailer_id": retailer_id,
        "category": req.category,
        "name": req.name,
        "brand": req.brand,
        "market_price": req.market_price,
        "club_price": req.club_price,
        "image": req.image,
        "images": [req.image],
        "rating": 4.5,
        "reviews_count": 0,
        "specs": req.specs,
        "description": req.description or "",
        "created_at": now_iso(),
    }
    await db.products.insert_one(p.copy())
    p.pop("_id", None)
    return p


@api_router.delete("/retailers/{retailer_id}/products/{product_id}")
async def delete_retailer_product(retailer_id: str, product_id: str):
    await db.products.delete_one({"id": product_id, "retailer_id": retailer_id})
    return {"ok": True}


@api_router.get("/retailers/{retailer_id}/analytics")
async def retailer_analytics(retailer_id: str):
    r = await db.retailers.find_one({"id": retailer_id}, {"_id": 0})
    if not r:
        raise HTTPException(404, "Retailer not found")
    products = await db.products.find({"retailer_id": retailer_id}, {"_id": 0}).to_list(200)
    product_ids = [p["id"] for p in products]
    clubs = await db.clubs.find({"product_id": {"$in": product_ids}}, {"_id": 0}).to_list(100) if product_ids else []
    total_buyers = sum(c.get("buyers_joined", 0) for c in clubs)
    active_clubs = len(clubs)
    # nearby demand across categories the retailer serves
    all_clubs = await db.clubs.find({}, {"_id": 0}).to_list(200)
    cat_demand: dict = {}
    for c in all_clubs:
        p = await db.products.find_one({"id": c["product_id"]}, {"_id": 0})
        if p:
            cat_demand[p["category"]] = cat_demand.get(p["category"], 0) + c.get("buyers_joined", 0)
    top_categories = sorted(
        [{"category": k, "demand": v} for k, v in cat_demand.items()],
        key=lambda x: -x["demand"],
    )[:5]
    return {
        "retailer": r,
        "total_products": len(products),
        "active_clubs": active_clubs,
        "total_interested_buyers": total_buyers,
        "estimated_revenue": total_buyers * 3500,
        "top_categories": top_categories,
    }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
