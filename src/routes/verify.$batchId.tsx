import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, ShieldAlert, ShieldQuestion, SearchX, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { StatusBadge } from "@/components/StatusBadge";
import { ProductImage } from "@/components/ProductImage";
import { CekKeaslianAgent } from "@/components/CekKeaslianAgent";
import { fmtDate, splitIngredients } from "@/lib/labels";
import { DEMO_MODE } from "@/lib/demo-mode";
import { verifyDemoBatch } from "@/lib/demo-data";

export const Route = createFileRoute("/verify/$batchId")({
  ssr: !DEMO_MODE,
  head: () => ({
    meta: [
      { title: "Verifikasi Batch — CosmeticTrace" },
      {
        name: "description",
        content: "Informasi produk, komposisi, dan verifikasi integritas data batch skincare.",
      },
      { property: "og:title", content: "Verifikasi Batch — CosmeticTrace" },
      {
        property: "og:description",
        content: "Periksa kesesuaian data batch skincare dengan catatan blockchain.",
      },
    ],
  }),
  component: VerifyPage,
});

type VerifyResult = {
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
  records?: Array<{
    data_hash: string;
    transaction_hash: string | null;
    network_name: string;
    network_mode: string;
    transaction_status: string;
    recorded_at: string;
  }>;
};

const ICON = {
  sesuai: ShieldCheck,
  tidak_sesuai: ShieldAlert,
  belum_tercatat: ShieldQuestion,
  tidak_ditemukan: SearchX,
};
const STATUS_LABEL: Record<VerifyResult["status"], string> = {
  sesuai: "DATA SESUAI DENGAN CATATAN",
  tidak_sesuai: "DATA TIDAK SESUAI DENGAN CATATAN",
  belum_tercatat: "Data belum tercatat",
  tidak_ditemukan: "Data tidak ditemukan",
};
const PANEL = {
  sesuai: "bg-success/10 border-success text-success",
  tidak_sesuai: "bg-destructive/10 border-destructive text-destructive",
  belum_tercatat: "bg-warning/15 border-warning text-warning-foreground",
  tidak_ditemukan: "bg-muted border-border text-muted-foreground",
};

function VerifyPage() {
  const { batchId } = Route.useParams();
  const valid = /^[0-9a-f-]{36}$/i.test(batchId);
  const { data, isLoading, error } = useQuery({
    queryKey: ["verify", batchId],
    queryFn: async (): Promise<VerifyResult> => {
      if (!valid) return { status: "tidak_ditemukan" };
      if (DEMO_MODE) return verifyDemoBatch(batchId);
      const { data, error } = await supabase.rpc("verify_batch", { _batch_id: batchId });
      if (error) throw error;
      return data as unknown as VerifyResult;
    },
  });

  return (
    <div className="min-h-screen bg-hero">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-5">
        <Link to="/">
          <Logo />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Cari produk lain
        </Link>
      </header>
      <main className="mx-auto max-w-4xl px-6 pb-16">
        {isLoading && (
          <p className="py-20 text-center text-muted-foreground">Memeriksa data batch…</p>
        )}
        {error && (
          <p className="py-20 text-center text-destructive">
            Gagal memeriksa data: {(error as Error).message}
          </p>
        )}
        {data && <Result data={data} />}
      </main>
    </div>
  );
}

function Result({ data }: { data: VerifyResult }) {
  const Icon = ICON[data.status];
  const latestRecord =
    data.records?.find((record) => record.transaction_status !== "gagal") ?? data.records?.[0];
  return (
    <div className="space-y-6">
      <div className={`flex items-center gap-4 rounded-3xl border-2 p-6 ${PANEL[data.status]}`}>
        <Icon className="h-10 w-10 shrink-0" />
        <div>
          <p className="text-lg font-bold tracking-tight">{STATUS_LABEL[data.status]}</p>
          <p className="text-xs opacity-80">
            Status ditentukan dengan membandingkan data batch saat ini dengan catatan pencatatan
            terakhir.
          </p>
        </div>
      </div>

      {data.product && data.batch && (
        <>
          <div className="grid gap-6 rounded-3xl border bg-card p-6 shadow-soft md:grid-cols-[220px_1fr]">
            <ProductImage
              key={`${data.product.product_name}:${data.product.image_url ?? ""}`}
              productName={data.product.product_name}
              imageUrl={data.product.image_url}
              className="aspect-square w-full rounded-2xl object-cover"
            />
            <div>
              <StatusBadge tone="info">{data.product.category}</StatusBadge>
              <h1 className="mt-2 text-3xl font-semibold text-forest">
                {data.product.product_name}
              </h1>
              <p className="text-muted-foreground">
                {data.product.brand} · {data.product.producer_name || "Produsen"}
              </p>
              <p className="mt-3 text-sm">{data.product.description}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Produksi</dt>
                  <dd className="font-semibold">{fmtDate(data.batch.production_date)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Kedaluwarsa</dt>
                  <dd className="font-semibold">{fmtDate(data.batch.expiry_date)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <section className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="text-xl font-semibold">Komposisi</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {splitIngredients(data.batch.ingredients).map((i) => (
                <span key={i} className="rounded-full bg-secondary px-3 py-1 text-sm">
                  {i}
                </span>
              ))}
            </div>
          </section>
        </>
      )}
      {data.batch && (
        <CekKeaslianAgent
          key={`${data.batch.batch_number}:${latestRecord?.transaction_hash ?? ""}:${latestRecord?.data_hash ?? data.current_hash ?? ""}`}
          defaultTxSignature={latestRecord?.transaction_hash ?? ""}
          defaultSha256Hash={latestRecord?.data_hash ?? data.current_hash ?? ""}
          defaultBatchNumber={data.batch.batch_number}
          defaultBatchIngredients={data.batch.ingredients}
        />
      )}
      <p className="text-center text-xs text-muted-foreground">
        QR Code bukan bukti tunggal keaslian fisik produk. Hasil ini tidak menyatakan produk “100%
        asli” atau “100% aman”, dan bukan verifikasi resmi BPOM.
      </p>
    </div>
  );
}
