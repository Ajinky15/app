import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User } from "./api";

const KEY_USER = "bh_user";
const KEY_LOC = "bh_location";
const KEY_ONBOARDED = "bh_onboarded";

export const store = {
  async setUser(u: User) { await AsyncStorage.setItem(KEY_USER, JSON.stringify(u)); },
  async getUser(): Promise<User | null> {
    const v = await AsyncStorage.getItem(KEY_USER); return v ? JSON.parse(v) : null;
  },
  async clearUser() { await AsyncStorage.removeItem(KEY_USER); },
  async clearLocation() { await AsyncStorage.removeItem(KEY_LOC); },
  async setLocation(loc: { lat: number; lng: number; address: string; radius_km: number }) {
    await AsyncStorage.setItem(KEY_LOC, JSON.stringify(loc));
  },
  async getLocation() {
    const v = await AsyncStorage.getItem(KEY_LOC); return v ? JSON.parse(v) : null;
  },
  async setOnboarded() { await AsyncStorage.setItem(KEY_ONBOARDED, "1"); },
  async isOnboarded() { return (await AsyncStorage.getItem(KEY_ONBOARDED)) === "1"; },
};
