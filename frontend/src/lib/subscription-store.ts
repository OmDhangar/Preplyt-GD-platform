import { create } from "zustand";
import { apiGet } from "./api";
import type { Subscription } from "./types";

interface SubscriptionState {
  subscription: Subscription | null;
  loading: boolean;
  fetchSubscription: () => Promise<void>;
  clear: () => void;
}

export const useSubscriptionStore = create<SubscriptionState>((set) => ({
  subscription: null,
  loading: false,
  fetchSubscription: async () => {
    set({ loading: true });
    try {
      const resp = await apiGet<{ subscription: Subscription }>("/subscriptions/me");
      set({ subscription: resp.data.subscription, loading: false });
    } catch {
      set({ subscription: null, loading: false });
    }
  },
  clear: () => set({ subscription: null }),
}));
