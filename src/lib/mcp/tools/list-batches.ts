import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_batches",
  title: "List accessible batches",
  description:
    "List production batches this signed-in account is allowed to access, including approval and recording status.",
  inputSchema: {},
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Sign in to CosmeticTrace to view batches.");
    const client = supabaseForUser(ctx);
    const { data, error } = await client
      .from("production_batches")
      .select(
        "id, batch_number, approval_status, blockchain_status, production_date, expiry_date, products(product_name, brand)",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new ToolError("Batches could not be loaded for this account.");
    const batches = (data ?? []).map((batch) => {
      const product = batch.products[0];
      return {
        id: batch.id,
        batch_number: batch.batch_number,
        approval_status: batch.approval_status,
        blockchain_status: batch.blockchain_status,
        production_date: batch.production_date,
        expiry_date: batch.expiry_date,
        product: product ? { product_name: product.product_name, brand: product.brand } : null,
      };
    });
    return {
      content: [
        {
          type: "text",
          text: batches.length
            ? batches
                .map(
                  (b) =>
                    `${b.id}: ${b.batch_number} — ${b.product?.product_name ?? "Product unavailable"} · ${b.approval_status} · ${b.blockchain_status}`,
                )
                .join("\n")
            : "No accessible batches.",
        },
      ],
      structuredContent: { batches },
    };
  },
});
