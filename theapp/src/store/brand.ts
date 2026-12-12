import { create } from "zustand";
import { persist } from "zustand/middleware";

export type HomeSection = { id: string; label: string; enabled: boolean };

export type BrandState = {
  brandName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  heroImage: string;
  heroHeading: string;
  heroSubheading: string;
  heroCta: string;
  announcement: string;
  announcementEnabled: boolean;
  homeSections: HomeSection[];
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  font: string;
  buttonStyle: "rounded" | "pill" | "square";
  radius: string;
  footerText: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  social: { instagram: string; facebook: string; tiktok: string };
  hours: string;
  mapsUrl: string;
  deliveryRadiusKm: number;
  seoTitle: string;
  seoDescription: string;
  copyright: string;
  setField: <K extends keyof BrandState>(key: K, value: BrandState[K]) => void;
  reorderSection: (id: string, dir: "up" | "down") => void;
  reset: () => void;
};

const defaults: Omit<BrandState, "setField" | "reorderSection" | "reset"> = {
  brandName: "PINDI CRUST",
  tagline: "Artisanal Crust, Pure Happiness",
  logoUrl: "",
  faviconUrl: "",
  heroImage: "",
  heroHeading: "Wood-Fired. Hand-Stretched. Delivered Hot.",
  heroSubheading: "Rawalpindi's most awarded artisanal pizzeria, now at your door.",
  heroCta: "Order Now",
  announcement: "🔥 Free delivery on orders above Rs 2,000",
  announcementEnabled: true,
  homeSections: [
    { id: "hero", label: "Hero Banner", enabled: true },
    { id: "categories", label: "Categories", enabled: true },
    { id: "bestsellers", label: "Bestsellers", enabled: true },
    { id: "promo", label: "Promotional Banner", enabled: true },
    { id: "reviews", label: "Customer Reviews", enabled: true },
    { id: "app", label: "App Download CTA", enabled: false },
  ],
  primaryColor: "#840912",
  accentColor: "#fdba53",
  surfaceColor: "#fbf9f4",
  font: "Poppins",
  buttonStyle: "rounded",
  radius: "1rem",
  footerText: "Rawalpindi's finest wood-fired pizza since 2019.",
  contactPhone: "+92 51 111 74634",
  contactEmail: "hello@pindicrust.pk",
  contactAddress: "Main Boulevard, Bahria Town Phase 4, Rawalpindi",
  social: { instagram: "pindicrust", facebook: "pindicrust", tiktok: "pindicrust" },
  hours: "11:00 AM – 2:00 AM, daily",
  mapsUrl: "https://maps.google.com/?q=Bahria+Town+Phase+4+Rawalpindi",
  deliveryRadiusKm: 12,
  seoTitle: "PINDI CRUST — Artisanal Wood-Fired Pizza in Rawalpindi",
  seoDescription: "Order hand-stretched, wood-fired pizza delivered hot across Rawalpindi & Islamabad.",
  copyright: "© 2026 PINDI CRUST. All rights reserved.",
};

export const useBrandStore = create<BrandState>()(
  persist(
    (set, get) => ({
      ...defaults,
      setField: (key, value) => set({ [key]: value } as Partial<BrandState>),
      reorderSection: (id, dir) => {
        const sections = [...get().homeSections];
        const idx = sections.findIndex((s) => s.id === id);
        const swap = dir === "up" ? idx - 1 : idx + 1;
        if (swap < 0 || swap >= sections.length) return;
        const a = sections[idx];
        const b = sections[swap];
        if (!a || !b) return;
        sections[idx] = b;
        sections[swap] = a;
        set({ homeSections: sections });
      },
      reset: () => set({ ...defaults }),
    }),
    { name: "pindi-brand" },
  ),
);
