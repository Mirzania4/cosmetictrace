import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_batch",
  title: "Get batch details",
  description:
    "Retrieve details for a batch ID returned by list_batches, subject to the signed-in account's access.",
  inputSchema: { batch_id: z.string().uuid().describe("Batch ID returned by list_batches.") },
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async ({ batch_id }, ctx) => {
    if (!ctx.isAuthenticated())
      throw new ToolError("Sign in to CosmeticTrace to view batch details.");
    const client = supabaseForUser(ctx);
    const { data, error } = await client
      .from("production_batches")
      .select(
        "id, batch_number, approval_status, blockchain_status, production_date, expiry_date, ingredients_snapshot, products(product_name, brand)",
      )
      .eq("id", batch_id)
      .maybeSingle();
    if (error || !data) throw new ToolError("Batch not found or unavailable to this account.");
    const product = data.products[0];
    const batch = {
      id: data.id,
      batch_number: data.batch_number,
      approval_status: data.approval_status,
      blockchain_status: data.blockchain_status,
      production_date: data.production_date,
      expiry_date: data.expiry_date,
      ingredients_snapshot: data.ingredients_snapshot,
      product: product ? { product_name: product.product_name, brand: product.brand } : null,
    };
    return {
      content: [
        {
          type: "text",
          text: `${batch.batch_number} — ${batch.product?.product_name ?? "Product unavailable"}; approval: ${batch.approval_status}; recording: ${batch.blockchain_status}.`,
        },
      ],
      structuredContent: { batch },
    };
  },
});
