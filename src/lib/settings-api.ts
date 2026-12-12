import { supabase } from "./supabaseClient";
import { z } from "zod";

const paymentMethod = z.enum(["cod", "easypaisa", "jazzcash"]);
const storefrontSettings = z.object({
  revision: z.number().int().positive(),
  online_open: z.boolean(),
  online_methods: paymentMethod.array(),
  delivery_fee: z.number(),
  tax_rate: z.number(),
  hours_label: z.string(),
});
const storeSettings = storefrontSettings.extend({
  pos_open: z.boolean(),
  pos_methods: paymentMethod.array(),
});

export type StorefrontSettings = z.infer<typeof storefrontSettings>;
export type StoreSettings = z.infer<typeof storeSettings>;

export async function fetchStorefrontSettings(): Promise<StorefrontSettings> {
  const { data, error } = await supabase
    .from("storefront_settings")
    .select("*")
    .single();
  if (error) throw error;
  return storefrontSettings.parse(data);
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const { data, error } = await supabase.rpc("get_store_settings");
  if (error) throw error;
  if (!data) throw new Error("PC: Store settings are unavailable.");
  return storeSettings.parse(Array.isArray(data) ? data[0] : data);
}

export async function publishStoreSettings(
  settings: StoreSettings,
): Promise<StoreSettings> {
  const { data, error } = await supabase.rpc("update_store_settings", {
    p_revision: settings.revision,
    p_online_open: settings.online_open,
    p_pos_open: settings.pos_open,
    p_online_methods: settings.online_methods,
    p_pos_methods: settings.pos_methods,
    p_delivery_fee: settings.delivery_fee,
    p_tax_rate: settings.tax_rate,
    p_hours_label: settings.hours_label,
  });
  if (error) throw error;
  if (!data) throw new Error("PC: Store settings could not be published.");
  return storeSettings.parse(Array.isArray(data) ? data[0] : data);
}
