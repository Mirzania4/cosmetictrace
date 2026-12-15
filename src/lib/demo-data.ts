import type { Database } from "@/integrations/supabase/types";
import { DEMO_ADMIN_ID, DEMO_PRODUCER_ID, getDemoRole } from "@/lib/demo-mode";

type Tables = Database["public"]["Tables"];
type Product = Tables["products"]["Row"];
type Batch = Tables["production_batches"]["Row"];
type ApprovalLog = Tables["approval_logs"]["Row"];
type BlockchainRecord = Tables["blockchain_records"]["Row"];
type DemoBlockchainRecord = BlockchainRecord & {
  recorded_ingredients: string;
  explorer_url?: string;
};

type JoinedBatch = Batch & {
  products: Pick<
    Product,
    "id" | "product_name" | "brand" | "category" | "producer_name" | "is_demo" | "producer_id"
  > | null;
};
type JoinedApprovalLog = ApprovalLog & {
  production_batches: {
    batch_number: string;
    products: { product_name: string } | null;
  } | null;
};
type JoinedBlockchainRecord = DemoBlockchainRecord & {
  production_batches: {
    batch_number: string;
    products: { product_name: string } | null;
  } | null;
};

const STORAGE_KEYS = {
  products: "cosmetictrace-demo-products",
  batches: "cosmetictrace-demo-batches",
  logs: "cosmetictrace-demo-approval-logs",
  records: "cosmetictrace-demo-blockchain-records",
  analyses: "cosmetictrace-demo-analyses",
};

const createdAt = "2026-01-15T00:00:00.000Z";
const PRODUCT_1_ID = "11111111-1111-1111-1111-111111111111";
const PRODUCT_2_ID = "22222222-2222-2222-2222-222222222222";
const PRODUCT_3_ID = "33333333-3333-3333-3333-333333333333";
const PRODUCT_4_ID = "44444444-4444-4444-4444-444444444444";
const BATCH_1_ID = "aaaaaaaa-0000-0000-0000-000000000001";
const BATCH_2_ID = "aaaaaaaa-0000-0000-0000-000000000002";
const BATCH_3_ID = "aaaaaaaa-0000-0000-0000-000000000003";
const BATCH_4_ID = "aaaaaaaa-0000-0000-0000-000000000004";
const PRODUCT_5_ID = "7f4a8d1c-2b36-4f90-8c75-1a2e3b4c5d6e";
const PRODUCT_6_ID = "8b5e9f2d-3c47-4a01-9d86-2b3c4d5e6f70";
const PRODUCT_7_ID = "9c6f0a3e-4d58-4b12-ae97-3c4d5e6f7081";
const BATCH_5_ID = "b2c7d4a9-6e31-4f82-9a05-4d6e7f8091a2";
const BATCH_6_ID = "c3d8e5b0-7f42-4a93-8b16-5e7f8091a2b3";
const BATCH_7_ID = "d4e9f6c1-8053-4ba4-9c27-6f8091a2b3c4";
const newSeedCreatedAt = "2026-11-30T00:00:00.000Z";
const seedProducts: Product[] = [
  {
    id: PRODUCT_1_ID,
    producer_id: DEMO_PRODUCER_ID,
    producer_name: "PT NusaSkin",
    product_name: "Nusantara Aloe Vera Gel",
    brand: "NusaSkin",
    category: "Moisturizer",
    description: "Gel pelembap berbahan lidah buaya.",
    ingredients: "Aloe Vera Extract, Glycerin, Aqua",
    image_url: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=800",
    is_demo: true,
    created_at: createdAt,
    updated_at: createdAt,
  },
  {
    id: PRODUCT_2_ID,
    producer_id: DEMO_PRODUCER_ID,
    producer_name: "PT NusaSkin",
    product_name: "Bengkoang Brightening Toner",
    brand: "NusaSkin",
    category: "Toner",
    description: "Toner dengan ekstrak bengkoang.",
    ingredients: "Aqua, Pachyrhizus Erosus Root Extract, Butylene Glycol, Niacinamide",
    image_url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800",
    is_demo: true,
    created_at: createdAt,
    updated_at: createdAt,
  },
  {
    id: PRODUCT_3_ID,
    producer_id: DEMO_PRODUCER_ID,
    producer_name: "CV Rempah Ayu",
    product_name: "Kunyit Glow Serum",
    brand: "Rempah Ayu",
    category: "Serum",
    description: "Serum dengan ekstrak kunyit.",
    ingredients: "Aqua, Curcuma Longa Root Extract, Glycerin, Phenoxyethanol",
    image_url: "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=800",
    is_demo: true,
    created_at: createdAt,
    updated_at: createdAt,
  },
  {
    id: PRODUCT_4_ID,
    producer_id: DEMO_PRODUCER_ID,
    producer_name: "CV Rempah Ayu",
    product_name: "Kopi Gayo Facial Wash",
    brand: "Rempah Ayu",
    category: "Facial Wash",
    description: "Sabun wajah dengan ekstrak kopi.",
    ingredients: "Aqua, Coffea Arabica Seed Extract, Cocos Nucifera Oil, Sodium Cocoyl Isethionate",
    image_url: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800",
    is_demo: true,
    created_at: createdAt,
    updated_at: createdAt,
  },
];

const addedSeedProducts: Product[] = [
  {
    id: PRODUCT_5_ID,
    producer_id: DEMO_PRODUCER_ID,
    producer_name: "CosmeticTrace Indonesia",
    product_name: "Facial Wash Ekstrak Bengkoang & Lidah Buaya",
    brand: "NusaSkin",
    category: "Facial Wash",
    description: "Pembersih wajah dengan ekstrak bengkoang dan lidah buaya.",
    ingredients:
      "Aqua, Pachyrhizus Erosus Root Extract, Aloe Barbadensis Leaf Extract, Glycerin, Cocamidopropyl Betaine",
    image_url: "/images/products/facial-wash-bengkoang-aloe.svg",
    is_demo: true,
    created_at: newSeedCreatedAt,
    updated_at: newSeedCreatedAt,
  },
  {
    id: PRODUCT_6_ID,
    producer_id: DEMO_PRODUCER_ID,
    producer_name: "CosmeticTrace Indonesia",
    product_name: "Moisturizer Minyak Kelapa & Centella",
    brand: "Rempah Ayu",
    category: "Moisturizer",
    description: "Pelembap dengan minyak kelapa dan ekstrak centella.",
    ingredients: "Aqua, Cocos Nucifera Oil, Centella Asiatica Extract, Glycerin, Cetearyl Alcohol",
    image_url: "/images/products/moisturizer-coconut-centella.svg",
    is_demo: true,
    created_at: newSeedCreatedAt,
    updated_at: newSeedCreatedAt,
  },
  {
    id: PRODUCT_7_ID,
    producer_id: DEMO_PRODUCER_ID,
    producer_name: "CosmeticTrace Indonesia",
    product_name: "Essence Kopi & Niacinamide",
    brand: "Kopi Gayo",
    category: "Essence",
    description: "Essence dengan ekstrak kopi dan niacinamide.",
    ingredients: "Aqua, Coffea Arabica Seed Extract, Niacinamide, Glycerin, Butylene Glycol",
    image_url: "/images/products/essence-coffee-niacinamide.svg",
    is_demo: true,
    created_at: newSeedCreatedAt,
    updated_at: newSeedCreatedAt,
  },
];

const allSeedProducts = [...seedProducts, ...addedSeedProducts];

const seedBatches: Batch[] = [
  {
    id: BATCH_1_ID,
    product_id: PRODUCT_1_ID,
    batch_number: "NS-2026-001",
    production_date: "2026-10-01",
    expiry_date: "2028-10-01",
    ingredients_snapshot: "Aloe Vera Extract, Glycerin, Aqua",
    approval_status: "disetujui",
    blockchain_status: "tercatat",
    rejection_note: null,
    created_at: createdAt,
    updated_at: createdAt,
  },
  {
    id: BATCH_2_ID,
    product_id: PRODUCT_2_ID,
    batch_number: "NS-2026-002",
    production_date: "2026-10-05",
    expiry_date: "2028-10-05",
    ingredients_snapshot: "Aqua, Pachyrhizus Erosus Root Extract, Butylene Glycol, Niacinamide",
    approval_status: "menunggu",
    blockchain_status: "belum",
    rejection_note: null,
    created_at: createdAt,
    updated_at: createdAt,
  },
  {
    id: BATCH_3_ID,
    product_id: PRODUCT_3_ID,
    batch_number: "RA-2026-010",
    production_date: "2026-09-15",
    expiry_date: "2028-09-15",
    ingredients_snapshot: "Aqua, Curcuma Longa Root Extract, Glycerin, Phenoxyethanol",
    approval_status: "disetujui",
    blockchain_status: "menunggu_pencatatan",
    rejection_note: null,
    created_at: createdAt,
    updated_at: createdAt,
  },
  {
    id: BATCH_4_ID,
    product_id: PRODUCT_4_ID,
    batch_number: "RA-2026-020",
    production_date: "2026-08-20",
    expiry_date: "2028-08-20",
    ingredients_snapshot: "Aqua, Coffea Arabica Seed Extract, Sodium Lauryl Sulfate, Fragrance",
    approval_status: "disetujui",
    blockchain_status: "tercatat",
    rejection_note: null,
    created_at: createdAt,
    updated_at: createdAt,
  },
];

const addedSeedBatches: Batch[] = [
  {
    id: BATCH_5_ID,
    product_id: PRODUCT_5_ID,
    batch_number: "BK-2026-002",
    production_date: "2026-11-15",
    expiry_date: "2028-11-15",
    ingredients_snapshot:
      "Aqua, Pachyrhizus Erosus Root Extract, Aloe Barbadensis Leaf Extract, Glycerin, Cocamidopropyl Betaine",
    approval_status: "menunggu",
    blockchain_status: "belum",
    rejection_note: null,
    created_at: newSeedCreatedAt,
    updated_at: newSeedCreatedAt,
  },
  {
    id: BATCH_6_ID,
    product_id: PRODUCT_6_ID,
    batch_number: "MK-2026-003",
    production_date: "2026-11-20",
    expiry_date: "2028-11-20",
    ingredients_snapshot:
      "Aqua, Cocos Nucifera Oil, Centella Asiatica Extract, Glycerin, Cetearyl Alcohol",
    approval_status: "menunggu",
    blockchain_status: "belum",
    rejection_note: null,
    created_at: newSeedCreatedAt,
    updated_at: newSeedCreatedAt,
  },
  {
    id: BATCH_7_ID,
    product_id: PRODUCT_7_ID,
    batch_number: "KP-2026-004",
    production_date: "2026-11-25",
    expiry_date: "2028-11-25",
    ingredients_snapshot:
      "Aqua, Coffea Arabica Seed Extract, Niacinamide, Glycerin, Butylene Glycol",
    approval_status: "menunggu",
    blockchain_status: "belum",
    rejection_note: null,
    created_at: newSeedCreatedAt,
    updated_at: newSeedCreatedAt,
  },
];

const allSeedBatches = [...seedBatches, ...addedSeedBatches];

const seedLogs: ApprovalLog[] = [
  {
    id: "log-demo-1",
    batch_id: BATCH_1_ID,
    admin_id: null,
    decision: "disetujui",
    notes: "Batch disetujui",
    created_at: createdAt,
  },
  {
    id: "log-demo-2",
    batch_id: BATCH_3_ID,
    admin_id: null,
    decision: "disetujui",
    notes: "Batch disetujui",
    created_at: createdAt,
  },
  {
    id: "log-demo-3",
    batch_id: BATCH_4_ID,
    admin_id: null,
    decision: "disetujui",
    notes: "Batch disetujui",
    created_at: createdAt,
  },
];

const seedRecords: DemoBlockchainRecord[] = [
  {
    id: "record-demo-1",
    batch_id: BATCH_1_ID,
    data_hash: "ccc58e6d2b78c63de49a8ab02c571cc43986cb4a6ff321d7295cb67f625a4163",
    transaction_hash: null,
    network_name: "Catatan Integritas Lokal (Off-Chain)",
    network_mode: "demo",
    transaction_status: "simulasi_tercatat",
    recorded_at: createdAt,
    recorded_ingredients: "Aloe Vera Extract, Glycerin, Aqua",
  },
  {
    id: "record-demo-4",
    batch_id: BATCH_4_ID,
    data_hash: "6384d9a427eb072952d61c199f73e134db562d73bbe0756cc559f00fa3882435",
    transaction_hash: null,
    network_name: "Catatan Integritas Lokal (Off-Chain)",
    network_mode: "demo",
    transaction_status: "simulasi_tercatat",
    recorded_at: createdAt,
    recorded_ingredients:
      "Aqua, Coffea Arabica Seed Extract, Cocos Nucifera Oil, Sodium Cocoyl Isethionate",
  },
];

function readList<T extends { id: string }>(key: string, seed: T[], additions: T[] = []): T[] {
  const migrationKey = `${key}:seed-v2`;
  const raw = window.localStorage.getItem(key);
  if (raw === null) {
    if (additions.length > 0) window.localStorage.setItem(migrationKey, "applied");
    return seed.map((item) => ({ ...item }));
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Data lokal (${key}) rusak. Hapus data aplikasi dari penyimpanan browser.`);
  }
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (item) => item && typeof item === "object" && "id" in item && typeof item.id === "string",
    )
  ) {
    throw new Error(
      `Format data lokal (${key}) tidak valid. Hapus data aplikasi dari penyimpanan browser.`,
    );
  }
  const items = parsed as T[];
  if (additions.length === 0 || window.localStorage.getItem(migrationKey) === "applied")
    return items;

  const existingIds = new Set(items.map((item) => item.id));
  const merged = [
    ...items,
    ...additions.filter((item) => !existingIds.has(item.id)).map((item) => ({ ...item })),
  ];
  writeList(key, merged);
  window.localStorage.setItem(migrationKey, "applied");
  return merged;
}

function writeList<T extends { id: string }>(key: string, items: T[]): void {
  window.localStorage.setItem(key, JSON.stringify(items));
}

function currentRole(): "admin" | "produsen" {
  const role = getDemoRole();
  if (!role) throw new Error("Pilih peran terlebih dahulu.");
  return role;
}

function newId(): string {
  return crypto.randomUUID();
}

function joinBatch(batch: Batch, products: Product[]): JoinedBatch {
  const product = products.find((item) => item.id === batch.product_id);
  const { id, product_name, brand, category, producer_name, is_demo, producer_id } = product ?? {
    id: "",
    product_name: "",
    brand: "",
    category: "",
    producer_name: "",
    is_demo: true,
    producer_id: null,
  };
  return {
    ...batch,
    products: product
      ? { id, product_name, brand, category, producer_name, is_demo, producer_id }
      : null,
  };
}

export function getDemoProducts(): Product[] {
  const role = currentRole();
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  return role === "admin"
    ? products
    : products.filter((product) => product.producer_id === DEMO_PRODUCER_ID);
}

export function getDemoBatches(): JoinedBatch[] {
  const role = currentRole();
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  const productIds = new Set(
    role === "admin"
      ? products.map((product) => product.id)
      : products
          .filter((product) => product.producer_id === DEMO_PRODUCER_ID)
          .map((product) => product.id),
  );
  return readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches)
    .filter((batch) => productIds.has(batch.product_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((batch) => joinBatch(batch, products));
}

export function searchDemoBatches(term: string) {
  const query = term.trim().toLowerCase();
  if (query.length < 2) return [];
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  return readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches)
    .filter((batch) => batch.approval_status === "disetujui")
    .map((batch) => ({
      batch,
      product: products.find((product) => product.id === batch.product_id),
    }))
    .filter(
      ({ batch, product }) =>
        product &&
        [product.product_name, product.brand, batch.batch_number].some((value) =>
          value.toLowerCase().includes(query),
        ),
    )
    .slice(0, 20)
    .map(({ batch, product }) => ({
      batch_id: batch.id,
      batch_number: batch.batch_number,
      product_name: product!.product_name,
      brand: product!.brand,
      category: product!.category,
      blockchain_status: batch.blockchain_status,
      is_demo: true,
    }));
}

export function getDemoProducerCount(): number {
  currentRole();
  return 2;
}

export function getDemoApprovalLogs(): JoinedApprovalLog[] {
  currentRole();
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  const batches = readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches);
  return readList(STORAGE_KEYS.logs, seedLogs)
    .map((log) => {
      const batch = batches.find((item) => item.id === log.batch_id);
      const product = batch ? products.find((item) => item.id === batch.product_id) : undefined;
      return {
        ...log,
        production_batches: batch
          ? {
              batch_number: batch.batch_number,
              products: product ? { product_name: product.product_name } : null,
            }
          : null,
      };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 8);
}

export function getDemoBlockchainRecords(): JoinedBlockchainRecord[] {
  currentRole();
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  const batches = readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches);
  return readList(STORAGE_KEYS.records, seedRecords)
    .map((record) => {
      const batch = batches.find((item) => item.id === record.batch_id);
      const product = batch ? products.find((item) => item.id === batch.product_id) : undefined;
      return {
        ...record,
        production_batches: batch
          ? {
              batch_number: batch.batch_number,
              products: product ? { product_name: product.product_name } : null,
            }
          : null,
      };
    })
    .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
}

export function saveDemoProduct(
  input: Pick<
    Product,
    "product_name" | "brand" | "category" | "description" | "ingredients" | "image_url"
  >,
  id?: string,
): void {
  const role = currentRole();
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  if (id) {
    const index = products.findIndex(
      (product) =>
        product.id === id && (role === "admin" || product.producer_id === DEMO_PRODUCER_ID),
    );
    if (index < 0)
      throw new Error("Produk tidak ditemukan atau tidak dapat dikelola oleh peran ini.");
    const existing = products[index];
    if (!existing) throw new Error("Produk tidak ditemukan.");
    products[index] = { ...existing, ...input, updated_at: new Date().toISOString() };
  } else {
    const now = new Date().toISOString();
    products.push({
      ...input,
      id: newId(),
      producer_id: DEMO_PRODUCER_ID,
      producer_name: role === "admin" ? "PT NusaSkin" : "CosmeticTrace Indonesia",
      is_demo: true,
      created_at: now,
      updated_at: now,
    });
  }
  writeList(STORAGE_KEYS.products, products);
}

export function deleteDemoProduct(id: string): void {
  const role = currentRole();
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  if (
    !products.some(
      (product) =>
        product.id === id && (role === "admin" || product.producer_id === DEMO_PRODUCER_ID),
    )
  ) {
    throw new Error("Produk tidak ditemukan atau tidak dapat dikelola oleh peran ini.");
  }
  writeList(
    STORAGE_KEYS.products,
    products.filter((product) => product.id !== id),
  );
  const batches = readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches).filter(
    (batch) => batch.product_id !== id,
  );
  const batchIds = new Set(batches.map((batch) => batch.id));
  writeList(STORAGE_KEYS.batches, batches);
  writeList(
    STORAGE_KEYS.logs,
    readList(STORAGE_KEYS.logs, seedLogs).filter((log) => batchIds.has(log.batch_id)),
  );
  writeList(
    STORAGE_KEYS.records,
    readList(STORAGE_KEYS.records, seedRecords).filter((record) => batchIds.has(record.batch_id)),
  );
}

type DemoBatchInput = Pick<
  Batch,
  | "product_id"
  | "batch_number"
  | "production_date"
  | "expiry_date"
  | "ingredients_snapshot"
  | "approval_status"
  | "rejection_note"
>;

export function saveDemoBatch(input: DemoBatchInput, id?: string): void {
  if (currentRole() !== "produsen") throw new Error("Hanya Produsen yang dapat mengubah batch.");
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  if (
    !products.some(
      (product) => product.id === input.product_id && product.producer_id === DEMO_PRODUCER_ID,
    )
  ) {
    throw new Error("Produk yang dipilih bukan milik Produsen ini.");
  }
  const batches = readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches);
  if (
    batches.some(
      (batch) =>
        batch.id !== id &&
        batch.product_id === input.product_id &&
        batch.batch_number === input.batch_number,
    )
  ) {
    throw new Error("Nomor batch sudah digunakan untuk produk ini.");
  }
  const now = new Date().toISOString();
  if (id) {
    const index = batches.findIndex((batch) => batch.id === id);
    if (index < 0) throw new Error("Batch tidak ditemukan.");
    const existing = batches[index];
    if (!existing) throw new Error("Batch tidak ditemukan.");
    batches[index] = { ...existing, ...input, updated_at: now };
  } else {
    batches.push({
      ...input,
      id: newId(),
      blockchain_status: "belum",
      created_at: now,
      updated_at: now,
    });
  }
  writeList(STORAGE_KEYS.batches, batches);
}

export function submitDemoBatch(id: string): void {
  if (currentRole() !== "produsen") throw new Error("Hanya Produsen yang dapat mengajukan batch.");
  updateDemoBatch(id, { approval_status: "menunggu", rejection_note: null });
}

export function deleteDemoBatch(id: string): void {
  if (currentRole() !== "produsen") throw new Error("Hanya Produsen yang dapat menghapus batch.");
  writeList(
    STORAGE_KEYS.batches,
    readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches).filter(
      (batch) => batch.id !== id,
    ),
  );
  writeList(
    STORAGE_KEYS.logs,
    readList(STORAGE_KEYS.logs, seedLogs).filter((log) => log.batch_id !== id),
  );
  writeList(
    STORAGE_KEYS.records,
    readList(STORAGE_KEYS.records, seedRecords).filter((record) => record.batch_id !== id),
  );
}

function updateDemoBatch(id: string, patch: Partial<Batch>): void {
  const batches = readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches);
  const index = batches.findIndex((batch) => batch.id === id);
  if (index < 0) throw new Error("Batch tidak ditemukan.");
  const existing = batches[index];
  if (!existing) throw new Error("Batch tidak ditemukan.");
  batches[index] = { ...existing, ...patch, updated_at: new Date().toISOString() };
  writeList(STORAGE_KEYS.batches, batches);
}

export function reviewDemoBatch(
  id: string,
  decision: "disetujui" | "ditolak",
  notes: string,
): void {
  if (currentRole() !== "admin") throw new Error("Hanya Admin yang dapat meninjau batch.");
  if (decision === "ditolak" && !notes.trim()) throw new Error("Alasan penolakan wajib diisi.");
  const batches = readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches);
  const batch = batches.find((item) => item.id === id);
  if (!batch || batch.approval_status !== "menunggu")
    throw new Error("Batch tidak tersedia untuk ditinjau.");
  updateDemoBatch(id, {
    approval_status: decision,
    blockchain_status: decision === "disetujui" ? "menunggu_pencatatan" : "belum",
    rejection_note: decision === "ditolak" ? notes.trim() : null,
  });
  const logs = readList(STORAGE_KEYS.logs, seedLogs);
  logs.push({
    id: newId(),
    batch_id: id,
    admin_id: DEMO_ADMIN_ID,
    decision,
    notes: notes.trim() || "Catatan internal",
    created_at: new Date().toISOString(),
  });
  writeList(STORAGE_KEYS.logs, logs);
}

export type DemoBatchTransaction = {
  txHash?: string;
  network?: string;
  explorerUrl?: string;
};

export function recordDemoBatch(
  id: string,
  sha256Hash: string,
  transaction?: DemoBatchTransaction,
): void {
  if (currentRole() !== "admin") throw new Error("Hanya Admin yang dapat mencatat batch.");
  if (!/^[\da-f]{64}$/i.test(sha256Hash))
    throw new Error("Hash SHA-256 harus terdiri dari 64 karakter hexadecimal.");
  const batch = readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches).find(
    (item) => item.id === id,
  );
  if (!batch || batch.approval_status !== "disetujui")
    throw new Error("Hanya batch yang disetujui yang dapat dicatat.");
  const isSolanaRecord = Boolean(transaction?.txHash);
  updateDemoBatch(id, { blockchain_status: "tercatat" });
  const records = readList(STORAGE_KEYS.records, seedRecords);
  records.push({
    id: newId(),
    batch_id: id,
    data_hash: sha256Hash,
    transaction_hash: transaction?.txHash ?? null,
    network_name: isSolanaRecord
      ? transaction?.network || "Solana Devnet"
      : "Catatan Integritas Lokal (Off-Chain)",
    network_mode: isSolanaRecord ? "devnet" : "demo",
    transaction_status: isSolanaRecord ? "confirmed" : "simulasi_tercatat",
    recorded_at: new Date().toISOString(),
    recorded_ingredients: batch.ingredients_snapshot,
    ...(isSolanaRecord && transaction?.explorerUrl
      ? { explorer_url: transaction.explorerUrl }
      : {}),
  });
  writeList(STORAGE_KEYS.records, records);
}

type LegacyDemoAnalysis = {
  id: string;
  engine: string;
  note: string;
  items: Array<{
    ingredient: string;
    recognized: boolean;
    ai_description: string | null;
    local: { name: string; description: string; references: string; evidence_note: string } | null;
  }>;
};

export type DemoVerifyResult = {
  status: "sesuai" | "tidak_sesuai" | "belum_tercatat" | "tidak_ditemukan";
  current_hash?: string | null;
  batch?: {
    id: string;
    batch_number: string;
    production_date: string;
    expiry_date: string;
    ingredients: string;
  };
  product?: {
    product_name: string;
    brand: string;
    category: string;
    description: string;
    image_url: string | null;
    producer_name: string;
    is_demo: boolean;
  };
  ai?: {
    engine: string;
    note: string | null;
    items: Array<{
      ingredient: string;
      recognized: boolean;
      ai_description: string | null;
      local: {
        name: string;
        description: string;
        references: string;
        evidence_note: string;
      } | null;
    }>;
  } | null;
  records?: Array<{
    data_hash: string;
    transaction_hash: string;
    network_name: string;
    network_mode: string;
    transaction_status: string;
    recorded_at: string;
    explorer_url?: string;
  }>;
};

export function verifyDemoBatch(batchId: string): DemoVerifyResult {
  const products = readList(STORAGE_KEYS.products, allSeedProducts, addedSeedProducts);
  const batch = readList(STORAGE_KEYS.batches, allSeedBatches, addedSeedBatches).find(
    (item) => item.id === batchId,
  );
  if (!batch) return { status: "tidak_ditemukan" };
  const product = products.find((item) => item.id === batch.product_id);
  if (!product) return { status: "tidak_ditemukan" };
  const records = readList(STORAGE_KEYS.records, seedRecords)
    .filter((item) => item.batch_id === batchId)
    .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
  const currentRecord = records[0];
  const analysis = readList<LegacyDemoAnalysis>(STORAGE_KEYS.analyses, []).find(
    (item) => item.id === batchId,
  );
  return {
    status: !currentRecord
      ? "belum_tercatat"
      : currentRecord.recorded_ingredients === batch.ingredients_snapshot
        ? "sesuai"
        : "tidak_sesuai",
    current_hash: currentRecord?.data_hash ?? null,
    batch: {
      id: batch.id,
      batch_number: batch.batch_number,
      production_date: batch.production_date,
      expiry_date: batch.expiry_date,
      ingredients: batch.ingredients_snapshot,
    },
    product: {
      product_name: product.product_name,
      brand: product.brand,
      category: product.category,
      description: product.description,
      image_url: product.image_url,
      producer_name: product.producer_name,
      is_demo: true,
    },
    ai: analysis
      ? {
          engine: analysis.engine,
          note: analysis.note,
          items: analysis.items.map((item) => ({
            ingredient: item.ingredient,
            recognized: item.recognized,
            ai_description: item.ai_description,
            local: item.local
              ? {
                  name: item.local.name,
                  description: item.local.description,
                  references: item.local.references,
                  evidence_note: item.local.evidence_note,
                }
              : null,
          })),
        }
      : null,
    records: records.map(
      ({
        data_hash,
        transaction_hash,
        network_name,
        network_mode,
        transaction_status,
        recorded_at,
        explorer_url,
      }) => ({
        data_hash,
        transaction_hash: transaction_hash ?? "",
        network_name,
        network_mode,
        transaction_status,
        recorded_at,
        ...(explorer_url ? { explorer_url } : {}),
      }),
    ),
  };
}
