import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getBatch from "./tools/get-batch";
import listBatches from "./tools/list-batches";
import listProducts from "./tools/list-products";

const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "pixel-perfect-replica",
  title: "Pixel Perfect Replica",
  version: "0.1.0",
  instructions:
    "Use CosmeticTrace tools to review products and production batches available to the signed-in account.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
    requireOAuthClientClaim: true,
  }),
  tools: [listProducts, listBatches, getBatch],
});
