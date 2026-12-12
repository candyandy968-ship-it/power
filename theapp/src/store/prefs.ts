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
      favorites: ["p1", "p6"],
      toggleFavorite: (id) =>
        set({
          favorites: get().favorites.includes(id)
            ? get().favorites.filter((f) => f !== id)
            : [...get().favorites, id],
        }),
      isFavorite: (id) => get().favorites.includes(id),
    }),
    { name: "pindi-prefs" },
  ),
);
