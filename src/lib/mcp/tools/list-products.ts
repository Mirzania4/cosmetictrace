import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

const toProductJson = (product: {
  id: string;
  product_name: string;
  brand: string;
  category: string;
  producer_name: string;
}) => ({
  id: product.id,
  product_name: product.product_name,
  brand: product.brand,
  category: product.category,
  producer_name: product.producer_name,
});

export default defineTool({
  name: "list_products",
  title: "List accessible products",
  description: "List products this signed-in account is allowed to access in CosmeticTrace.",
  inputSchema: {},
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Sign in to CosmeticTrace to view products.");
    const client = supabaseForUser(ctx);
    const { data, error } = await client
      .from("products")
      .select("id, product_name, brand, category, producer_name")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new ToolError("Products could not be loaded for this account.");
    const products = (data ?? []).map(toProductJson);
    return {
      content: [
        {
          type: "text",
          text: products.length
            ? products
                .map((p) => `${p.id}: ${p.product_name} — ${p.brand} (${p.category})`)
                .join("\n")
            : "No accessible products.",
        },
      ],
      structuredContent: { products },
    };
  },
});
