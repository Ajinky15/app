# BuyHive — Product Requirements Document

## Vision
AI-powered community commerce platform. Users near each other who want the same product form buying clubs to unlock bulk discounts from local retailers.

**Tagline**: Buy Together. Save Together. Shop Locally.

## MVP Scope (v1)
Buyer flow only. Retailer and Admin dashboards deferred.

### User Flow
1. **Splash** — logo, tagline, auto-redirect based on auth/onboarding state
2. **Onboarding** — 3 slides (Join clubs, Better prices, Support local)
3. **Login** — Mobile/Email OTP (mock, code `123456`)
4. **Location Setup** — Preset cities OR manual entry + radius chips (1/3/5/10/20km/Entire City)
5. **Home Tab** — Search, categories row, hero banner, Trending Clubs, Deals Ending Soon, AI Picks, Popular Products
6. **Community Map Tab** — Canvas-drawn map with buyer/retailer markers, radius selector, active clubs list, bottom-sheet on marker tap
7. **Clubs Tab** — Discover / My Clubs with progress bars & countdown
8. **Profile Tab** — Avatar, stats, menu (orders/clubs/wishlist/etc), logout
9. **Product Detail** — Image hero, AI Deal Score badge, price card, buying club progress with member avatars, AI Review Summary (pros/cons), AI Price Forecast, specs, nearby retailers, sticky Join CTA
10. **Club Room** — Header with progress + countdown, AI suggestion banner, live chat (polling every 5s), Join CTA if not member
11. **Club Complete** — Confetti celebration, discount card, delivery/pickup selection, payment deadline, checkout CTA

### AI Features (Emergent LLM Key + Gemini 3 Flash)
- **Product Summary**: Reviews → pros/cons/sentiment (LLM with heuristic fallback)
- **Deal Score**: 0–10 score with label + reasoning (heuristic based on savings & progress)
- **Recommendations**: Personalized product list with reasons
- **Price Prediction**: Wait vs buy-now guidance

### Backend (FastAPI + MongoDB)
- Auth: `/api/auth/send-otp`, `/api/auth/verify-otp`
- Data: `/api/categories`, `/api/products`, `/api/products/{id}`, `/api/retailers`, `/api/clubs`, `/api/clubs/{id}`
- Actions: `/api/clubs/{id}/join`, `/api/clubs/{id}/messages` (GET/POST)
- Map: `/api/map/entities?lat=&lng=&radius_km=`
- AI: `/api/ai/product-summary`, `/api/ai/deal-score`, `/api/ai/recommendations`, `/api/ai/price-prediction`
- User: `/api/users/{id}`, `/api/users/{id}/location`

### Seed Data (auto-inserted on startup)
- 15 product categories
- 8 products across categories
- 5 retailers
- 6 buying clubs (with seeded members)
- Sample chat messages

### Design System
- Emerald green brand (#047857) + monochrome (per design_guidelines.json)
- Plus Jakarta Sans style typography (system fallback)
- Rounded cards, soft shadows (tier 1), glassmorphic tab bar (iOS)
- Ionicons throughout

## Deferred (v2+)
- Retailer dashboard, Admin dashboard
- Real OTP (Twilio/SendGrid)
- Real Google Maps
- Payments/checkout
- Push notifications
- Voice search
- Referral rewards backend
