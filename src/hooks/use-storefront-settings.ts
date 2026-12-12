import { useQuery } from "@tanstack/react-query";
import { fetchStorefrontSettings } from "@/lib/settings-api";

export const storefrontSettingsKey = ["storefront-settings"] as const;

export function useStorefrontSettings() {
  return useQuery({
    queryKey: storefrontSettingsKey,
    queryFn: fetchStorefrontSettings,
    retry: 1,
  });
}
