import { z } from "zod";
import { supabase } from "./supabaseClient";

const kitchenStatus = z.enum(["pending", "preparing", "baking"]);
const kitchenQueueEntry = z.object({
  order_number: z.string(),
  source: z.enum(["online", "pos"]),
  status: kitchenStatus,
  placed_at: z.string(),
  items: z.array(
    z.object({
      name: z.string(),
      qty: z.number().int().positive(),
      add_ons: z.array(z.string()),
    }),
  ),
});
const nextKitchenStatus = z.enum([
  "preparing",
  "baking",
  "out_for_delivery",
  "delivered",
]);

export type KitchenOrder = z.infer<typeof kitchenQueueEntry>;

export async function fetchKitchenQueue(): Promise<KitchenOrder[]> {
  const { data, error } = await supabase
    .from("kitchen_queue")
    .select("order_number,source,status,placed_at,items")
    .order("placed_at", { ascending: true })
    .order("order_number", { ascending: true })
    .limit(200);
  if (error) throw error;
  return kitchenQueueEntry.array().parse(data ?? []);
}

export async function advanceKitchenOrder(
  orderNumber: string,
  expectedStatus: KitchenOrder["status"],
): Promise<z.infer<typeof nextKitchenStatus>> {
  const { data, error } = await supabase.rpc("advance_kitchen_order", {
    p_order_number: orderNumber,
    p_expected_status: expectedStatus,
  });
  if (error) throw error;
  return nextKitchenStatus.parse(data);
}
