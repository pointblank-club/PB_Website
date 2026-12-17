import { create } from "zustand";

type AuthStore = {
  authenticated: boolean;
  email: string | null;
  name: string | null;
  setAuth: (
    authenticated: boolean,
    email: string | null,
    name: string | null,
  ) => void;
  clearAuth: () => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  authenticated: false,
  email: null,
  name: null,
  setAuth: (authenticated, email, name) => set({ authenticated, email, name }),
  clearAuth: () => set({ authenticated: false, email: null, name: null }),
}));
