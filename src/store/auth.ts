import { create } from "zustand";
import { supabase } from "@/lib/supabaseClient";
import { fetchMyProfile, signOutUser, type Profile } from "@/lib/auth-api";

export type Role = "guest" | "customer" | "manager" | "admin" | "developer";

/*
 * Real Supabase Auth, wired up in Phase A of the roadmap.
 *
 * The store's *shape* (role/name/email/signOut) is kept the same as the
 * old UI-only mock on purpose, so every component that already reads
 * `useAuth()` keeps working unchanged. What changed is where the values
 * come from: `role` now reflects a `profiles` row in the real database
 * (see schema-phase3-auth.sql), guarded server-side by RLS — not
 * something the client can just set.
 *
 * Supabase itself persists the underlying session in localStorage, so
 * this store does NOT use zustand's `persist` middleware. Instead,
 * `init()` (called once from <AuthProvider>, mounted in __root.tsx)
 * restores whatever session already exists and keeps listening for
 * sign-in/out events for as long as the app is open.
 */
type AuthState = {
  role: Role;
  name: string;
  email: string;
  userId: string | null;
  /** True until the initial session check has finished. Gate any
   *  auth-sensitive UI (e.g. the /admin guard) on this being false. */
  isLoading: boolean;
  profileUnavailable: boolean;
  /** Call once at app startup. Returns an unsubscribe function. */
  init: () => () => void;
  signOut: () => Promise<void>;
  /** Internal — applies a freshly-fetched profile for the current identity. */
  _applyProfile: (profile: Profile) => void;
};

const guestState = {
  role: "guest" as Role,
  name: "Guest",
  email: "",
  userId: null,
};

export const useAuth = create<AuthState>()((set, get) => ({
  ...guestState,
  isLoading: true,
  profileUnavailable: false,

  _applyProfile: (profile) => {
    if (profile.id !== get().userId) return;
    set({
      role: profile.role,
      name: profile.name || profile.email,
      email: profile.email,
    });
  },

  init: () => {
    let generation = 0;
    let pending: ReturnType<typeof setTimeout> | undefined;

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const request = ++generation;
      clearTimeout(pending);

      if (!session) {
        set({ ...guestState, isLoading: false, profileUnavailable: false });
        return;
      }

      const userId = session.user.id;
      if (get().userId !== userId) {
        set({
          ...guestState,
          isLoading: true,
          profileUnavailable: false,
        });
      }

      // Supabase invokes listeners while holding its auth lock.
      pending = setTimeout(async () => {
        try {
          const profile = await fetchMyProfile();
          if (request !== generation) return;

          if (profile?.id !== userId) throw new Error("Profile unavailable");
          set({
            userId,
            role: profile.role,
            name: profile.name || profile.email,
            email: profile.email,
            isLoading: false,
            profileUnavailable: false,
          });
        } catch {
          if (request !== generation) return;

          set({
            ...guestState,
            isLoading: false,
            profileUnavailable: true,
          });
        }
      }, 0);
    });

    return () => {
      generation++;
      clearTimeout(pending);
      data.subscription.unsubscribe();
    };
  },

  signOut: async () => {
    await signOutUser();
    set({ ...guestState, isLoading: false, profileUnavailable: false });
  },
}));

export const isStaff = (role: Role) =>
  role === "admin" || role === "manager" || role === "developer";
