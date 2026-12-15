import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, Package, Layers, Clock, CheckCircle2, XCircle, Blocks } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/use-auth";
import { fetchBatches, fetchProducts } from "@/lib/queries";
import { PageHeader, StatCard, StatusBadge } from "@/components/StatusBadge";
import { batchStatus, fmtDateTime } from "@/lib/labels";
import { DEMO_MODE } from "@/lib/demo-mode";
import {
  getDemoApprovalLogs,
  getDemoBlockchainRecords,
  getDemoProducerCount,
} from "@/lib/demo-data";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — CosmeticTrace" },
      { name: "description", content: "Ringkasan produk, batch, dan status pencatatan." },
    ],
  }),
  component: Dashboard,
});

const DECISION: Record<string, string> = {
  diajukan: "Diajukan",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
  dicatat: "Dicatat ke blockchain",
};

function Dashboard() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";
  const products = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const batches = useQuery({ queryKey: ["batches"], queryFn: fetchBatches });
  const producers = useQuery({
    queryKey: ["producers-count"],
    enabled: isAdmin,
    queryFn: async () =>
      DEMO_MODE
        ? getDemoProducerCount()
        : ((
            await supabase
              .from("user_roles")
              .select("id", { count: "exact", head: true })
              .eq("role", "produsen")
          ).count ?? 0),
  });
  const logs = useQuery({
    queryKey: ["approval-logs"],
    queryFn: async () => {
      if (DEMO_MODE) return getDemoApprovalLogs();
      const { data } = await supabase
        .from("approval_logs")
        .select("*, production_batches(batch_number, products(product_name))")
        .order("created_at", { ascending: false })
        .limit(8);
      return data ?? [];
    },
  });
  const records = useQuery({
    queryKey: ["bc-count"],
    queryFn: async () =>
      DEMO_MODE
        ? getDemoBlockchainRecords().length
        : ((await supabase.from("blockchain_records").select("id", { count: "exact", head: true }))
            .count ?? 0),
  });

  const b = batches.data ?? [];
  const count = (f: (x: (typeof b)[number]) => boolean) => b.filter(f).length;
  const pending = count((x) => x.approval_status === "menunggu");
  const approved = count((x) => x.approval_status === "disetujui");
  const rejected = count((x) => x.approval_status === "ditolak");
  const recorded = count((x) => x.blockchain_status === "tercatat");
  const waitingChain = count((x) => x.blockchain_status === "menunggu_pencatatan");
  const draft = count((x) => x.approval_status === "draft");
  const bars = [
    { label: "Draft", v: draft, cls: "bg-muted-foreground/40" },
    { label: "Menunggu", v: pending, cls: "bg-warning" },
    { label: "Disetujui", v: approved - recorded, cls: "bg-primary" },
    { label: "Tercatat", v: recorded, cls: "bg-forest" },
    { label: "Ditolak", v: rejected, cls: "bg-destructive" },
  ];
  const max = Math.max(1, ...bars.map((x) => x.v));

  return (
    <div>
      <PageHeader
        title={isAdmin ? "Dashboard Admin" : "Dashboard Produsen"}
        desc={
          isAdmin
            ? "Pantau pengajuan batch, pencatatan hash, dan aktivitas sistem."
            : `Selamat datang${me?.full_name ? ", " + me.full_name : ""}. Kelola produk dan batch Anda.`
        }
      />
      {me?.role === null && (
        <p className="mb-4 rounded-xl bg-warning/15 p-3 text-sm">Akun Anda belum memiliki peran.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isAdmin && <StatCard label="Total produsen" value={producers.data ?? "…"} icon={Users} />}
        <StatCard
          label={isAdmin ? "Total produk" : "Produk saya"}
          value={products.data?.length ?? "…"}
          icon={Package}
        />
        <StatCard label="Total batch" value={b.length} icon={Layers} />
        <StatCard label="Menunggu persetujuan" value={pending} icon={Clock} />
        {!isAdmin && <StatCard label="Batch disetujui" value={approved} icon={CheckCircle2} />}
        {!isAdmin && <StatCard label="Batch ditolak" value={rejected} icon={XCircle} />}
        <StatCard
          label="Batch tercatat"
          value={recorded}
          icon={Blocks}
          hint={
            DEMO_MODE
              ? `${waitingChain} menunggu pencatatan · ${records.data ?? 0} catatan lokal`
              : `${waitingChain} menunggu pencatatan · ${records.data ?? 0} transaksi`
          }
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border bg-card p-6 shadow-soft lg:col-span-2">
          <h2 className="text-lg font-semibold">Status batch</h2>
          <div className="mt-6 flex h-44 items-end gap-3">
            {bars.map((x) => (
              <div key={x.label} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-sm font-semibold">{x.v}</span>
                <div
                  className={`w-full rounded-t-lg ${x.cls}`}
                  style={{ height: `${(x.v / max) * 120 + 4}px` }}
                />
                <span className="text-[11px] text-muted-foreground">{x.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border bg-card p-6 shadow-soft lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Aktivitas terbaru</h2>
            <Link to="/batch" className="text-sm text-forest hover:underline">
              Lihat batch
            </Link>
          </div>
          <ul className="mt-4 divide-y">
            {(logs.data ?? []).length === 0 && (
              <li className="py-3 text-sm text-muted-foreground">Belum ada aktivitas.</li>
            )}
            {(logs.data ?? []).map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium">
                    {l.production_batches?.products?.product_name} ·{" "}
                    <span className="font-mono">{l.production_batches?.batch_number}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{l.notes}</p>
                </div>
                <div className="text-right">
                  <StatusBadge
                    tone={
                      l.decision === "ditolak"
                        ? "danger"
                        : l.decision === "diajukan"
                          ? "warning"
                          : "success"
                    }
                  >
                    {DECISION[l.decision]}
                  </StatusBadge>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {fmtDateTime(l.created_at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border bg-card p-6 shadow-soft">
        <h2 className="text-lg font-semibold">Batch terbaru</h2>
        <div className="mt-3 divide-y">
          {b.slice(0, 5).map((x) => {
            const s = batchStatus(x.approval_status, x.blockchain_status);
            return (
              <div key={x.id} className="flex items-center justify-between py-3 text-sm">
                <span>
                  {x.products?.product_name} · <span className="font-mono">{x.batch_number}</span>
                </span>
                <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
              </div>
            );
          })}
          {b.length === 0 && <p className="py-3 text-sm text-muted-foreground">Belum ada batch.</p>}
        </div>
      </div>
    </div>
  );
}
