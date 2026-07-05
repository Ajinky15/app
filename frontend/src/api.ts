const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

async function req(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || `Request failed ${res.status}`);
  }
  return res.json();
}

export const api = {
  sendOtp: (identifier: string, method: "mobile" | "email") =>
    req("/auth/send-otp", { method: "POST", body: JSON.stringify({ identifier, method }) }),
  verifyOtp: (identifier: string, code: string) =>
    req("/auth/verify-otp", { method: "POST", body: JSON.stringify({ identifier, code }) }),
  categories: () => req("/categories"),
  products: (category?: string, q?: string) => {
    const p = new URLSearchParams();
    if (category) p.set("category", category);
    if (q) p.set("q", q);
    const qs = p.toString();
    return req(`/products${qs ? "?" + qs : ""}`);
  },
  product: (id: string) => req(`/products/${id}`),
  retailers: () => req("/retailers"),
  clubs: (trending?: boolean) => req(`/clubs${trending ? "?trending=true" : ""}`),
  club: (id: string) => req(`/clubs/${id}`),
  joinClub: (id: string, user_id: string) =>
    req(`/clubs/${id}/join`, { method: "POST", body: JSON.stringify({ user_id }) }),
  messages: (id: string) => req(`/clubs/${id}/messages`),
  postMessage: (id: string, user_id: string, text: string) =>
    req(`/clubs/${id}/messages`, { method: "POST", body: JSON.stringify({ user_id, text }) }),
  mapEntities: (lat: number, lng: number, radius_km: number) =>
    req(`/map/entities?lat=${lat}&lng=${lng}&radius_km=${radius_km}`),
  aiSummary: (product_name: string) =>
    req("/ai/product-summary", { method: "POST", body: JSON.stringify({ product_name, reviews: [] }) }),
  aiDealScore: (product_name: string, market_price: number, club_price: number, total_buyers: number, required_buyers: number) =>
    req("/ai/deal-score", { method: "POST", body: JSON.stringify({ product_name, market_price, club_price, total_buyers, required_buyers }) }),
  aiRecommend: (user_id?: string, location?: string) =>
    req("/ai/recommendations", { method: "POST", body: JSON.stringify({ user_id, location, interests: [] }) }),
  aiPricePred: (product_name: string, current_price: number, market_price: number) =>
    req("/ai/price-prediction", { method: "POST", body: JSON.stringify({ product_name, current_price, market_price }) }),
  setLocation: (user_id: string, lat: number, lng: number, address: string, radius_km: number) =>
    req(`/users/${user_id}/location`, { method: "POST", body: JSON.stringify({ user_id, lat, lng, address, radius_km }) }),

  // Referral
  applyReferral: (user_id: string, code: string) =>
    req(`/users/${user_id}/apply-referral`, { method: "POST", body: JSON.stringify({ code }) }),
  getReferrals: (user_id: string) => req(`/users/${user_id}/referrals`),

  // Retailer
  registerRetailer: (payload: { user_id: string; name: string; category: string; address: string; image?: string; lat?: number; lng?: number }) =>
    req("/retailers/register", { method: "POST", body: JSON.stringify(payload) }),
  myRetailer: (user_id: string) => req(`/retailers/mine?user_id=${user_id}`),
  retailerProducts: (retailer_id: string) => req(`/retailers/${retailer_id}/products`),
  addRetailerProduct: (retailer_id: string, payload: any) =>
    req(`/retailers/${retailer_id}/products`, { method: "POST", body: JSON.stringify(payload) }),
  deleteRetailerProduct: (retailer_id: string, product_id: string) =>
    req(`/retailers/${retailer_id}/products/${product_id}`, { method: "DELETE" }),
  retailerAnalytics: (retailer_id: string) => req(`/retailers/${retailer_id}/analytics`),
};

export type User = {
  id: string; identifier: string; name: string; avatar: string; method: string;
  role?: "buyer" | "retailer"; referral_code?: string; credits?: number;
  retailer_id?: string;
};
export type Category = { id: string; name: string; icon: string; color: string };
export type Product = {
  id: string; category: string; name: string; brand: string;
  market_price: number; club_price: number; image: string; images: string[];
  rating: number; reviews_count: number; specs: string[]; description: string;
};
export type Club = {
  id: string; product_id: string; buyers_joined: number; required_buyers: number;
  target_discount: number; expires_at: string; trending: boolean;
  members: { user_id: string; name: string; avatar: string }[];
  product?: Product;
};
