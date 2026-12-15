import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/demo-mode", () => ({
  DEMO_ADMIN_ID: "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee",
  DEMO_PRODUCER_ID: "dddddddd-dddd-dddd-dddd-dddddddddddd",
  getDemoRole: () => "admin",
}));

import {
  deleteDemoProduct,
  getDemoBatches,
  getDemoProducts,
  verifyDemoBatch,
} from "@/lib/demo-data";

const addedProductNames = [
  "Facial Wash Ekstrak Bengkoang & Lidah Buaya",
  "Moisturizer Minyak Kelapa & Centella",
  "Essence Kopi & Niacinamide",
];

describe("local starter products and batches", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("includes the three new products and pending batches in fresh local data", () => {
    const products = getDemoProducts();
    const batches = getDemoBatches();

    expect(
      products.filter((product) => addedProductNames.includes(product.product_name)),
    ).toHaveLength(3);
    const addedBatches = batches.filter((batch) =>
      ["BK-2026-002", "MK-2026-003", "KP-2026-004"].includes(batch.batch_number),
    );
    expect(addedBatches).toHaveLength(3);
    expect(addedBatches.every((batch) => batch.approval_status === "menunggu")).toBe(true);
  });

  it("adds new defaults to existing browser data without replacing user records", () => {
    const userProduct = {
      id: "11223344-5566-4778-899a-aabbccddeeff",
      producer_id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
      product_name: "Produk Milik Pengguna",
    };
    const userBatch = {
      id: "22334455-6677-4889-9aab-bbccddeeff00",
      product_id: userProduct.id,
      batch_number: "USER-2026-001",
      created_at: "2026-11-30T00:00:00.000Z",
    };
    localStorage.setItem("cosmetictrace-demo-products", JSON.stringify([userProduct]));
    localStorage.setItem("cosmetictrace-demo-batches", JSON.stringify([userBatch]));

    const products = getDemoProducts();
    const batches = getDemoBatches();

    expect(products.some((product) => product.id === userProduct.id)).toBe(true);
    expect(
      products.filter((product) => addedProductNames.includes(product.product_name)),
    ).toHaveLength(3);
    expect(batches.some((batch) => batch.id === userBatch.id)).toBe(true);
    expect(
      batches.filter((batch) =>
        ["BK-2026-002", "MK-2026-003", "KP-2026-004"].includes(batch.batch_number),
      ),
    ).toHaveLength(3);
  });

  it("does not restore an added default after the user deletes it", () => {
    const product = getDemoProducts().find((item) => item.product_name === addedProductNames[0]);
    if (!product) throw new Error("Expected starter product not found.");
    deleteDemoProduct(product.id);

    expect(getDemoProducts().some((item) => item.id === product.id)).toBe(false);
  });

  it("preserves previously saved analysis when verifying an older batch", () => {
    localStorage.setItem(
      "cosmetictrace-demo-analyses",
      JSON.stringify([
        {
          id: "aaaaaaaa-0000-0000-0000-000000000001",
          engine: "local_knowledge_demo",
          note: "Analisis tersimpan",
          analyzed_at: "2026-01-15T00:00:00.000Z",
          items: [
            {
              ingredient: "Aloe Vera Extract",
              recognized: true,
              common_name: "Lidah Buaya",
              ai_description: null,
              local: {
                ingredient_name: "Lidah Buaya",
                name: "Lidah Buaya",
                origin: "Pontianak",
                local_origin: "Pontianak",
                description: "Bahan kosmetik.",
                traditional_use: "Penggunaan tradisional.",
                references: "Referensi lama.",
                evidence_note: "Bukti terbatas.",
              },
            },
          ],
        },
      ]),
    );

    const result = verifyDemoBatch("aaaaaaaa-0000-0000-0000-000000000001");

    expect(result.ai).toEqual({
      engine: "local_knowledge_demo",
      note: "Analisis tersimpan",
      items: [
        {
          ingredient: "Aloe Vera Extract",
          recognized: true,
          ai_description: null,
          local: {
            name: "Lidah Buaya",
            description: "Bahan kosmetik.",
            references: "Referensi lama.",
            evidence_note: "Bukti terbatas.",
          },
        },
      ],
    });
  });
});
