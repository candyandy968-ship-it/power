import { create } from "zustand";
import { persist } from "zustand/middleware";

type PrefState = {
  favorites: string[];
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
};

export const usePrefs = create<PrefState>()(
  persist(
    (set, get) => ({
      favorites: [],
      toggleFavorite: (id) =>
        set({
          favorites: get().favorites.includes(id)
            ? get().favorites.filter((f) => f !== id)
            : [...get().favorites, id],
        }),
      isFavorite: (id) => get().favorites.includes(id),
    }),
    {
      name: "pindi-prefs",
      version: 1,
      migrate: (persisted) => {
        const stored = persisted as { favorites?: unknown } | null;
        const favorites = Array.isArray(stored?.favorites)
          ? stored.favorites
          : [];
        return {
          favorites: favorites.filter(
            (id): id is string =>
              typeof id === "string" && id !== "p1" && id !== "p6",
          ),
        };
      },
    },
  ),
);
