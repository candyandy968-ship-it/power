/**
 * Static store/business info.
 *
 * This is intentionally NOT fetched from Supabase yet: there's no admin
 * screen that edits it, so wiring it to the DB would only add network
 * latency and a loading state with zero real benefit. When an admin
 * "Store Info" editor is built, move this into a `store_info` table
 * (see schema-phase2.sql, which already has one — just unused for now)
 * and fetch it in the same places this file is imported.
 */
export const storeInfo = {
  brand: "PINDI CRUST",
  tagline: "Artisanal Crust, Pure Happiness",
  phone: "+92 51 111 74634",
  whatsapp: "923001234567",
  email: "hello@pindicrust.pk",
  merchantEasypaisa: "0300-1234567",
  merchantJazzcash: "0321-7654321",
  hours: "11:00 AM – 2:00 AM, daily",
  address: "Main Boulevard, Bahria Town Phase 4, Rawalpindi",
  deliveryRadius: "12 km",
};

export const stores = [
  { id: "st1", name: "Main Boulevard Crust", address: "Bahria Town Phase 4, Rawalpindi", hours: "Open Now · Closes 2:00 AM" },
  { id: "st2", name: "Westside Pindi", address: "Satellite Town, Block C, Rawalpindi", hours: "Opens Tomorrow 11:00 AM" },
  { id: "st3", name: "Islamabad F-7", address: "Jinnah Super Market, F-7, Islamabad", hours: "Open Now · Closes 1:00 AM" },
];
