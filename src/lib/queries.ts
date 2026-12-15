import { supabase } from "@/integrations/supabase/client";
import { DEMO_MODE } from "@/lib/demo-mode";
import { getDemoBatches, getDemoProducts } from "@/lib/demo-data";

export async function fetchProducts() {
  if (DEMO_MODE) return getDemoProducts();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchBatches() {
  if (DEMO_MODE) return getDemoBatches();
  const { data, error } = await supabase
    .from("production_batches")
    .select("*, products(id, product_name, brand, category, producer_name, is_demo, producer_id)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export type BatchRow = Awaited<ReturnType<typeof fetchBatches>>[number];
export type ProductRow = Awaited<ReturnType<typeof fetchProducts>>[number];

export function errMsg(e: unknown) {
  return e && typeof e === "object" && "message" in e
    ? String((e as { message: string }).message)
    : "Terjadi kesalahan";
}
