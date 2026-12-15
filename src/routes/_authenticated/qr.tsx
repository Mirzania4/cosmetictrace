import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, ExternalLink } from "lucide-react";
import { fetchBatches } from "@/lib/queries";
import { batchStatus, fmtDate } from "@/lib/labels";
import { PageHeader, StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/qr")({
  head: () => ({
    meta: [
      { title: "QR Code — CosmeticTrace" },
      { name: "description", content: "QR Code verifikasi untuk batch yang tercatat." },
    ],
  }),
  component: QrPage,
});

function QrPage() {
  const { data: batches = [] } = useQuery({ queryKey: ["batches"], queryFn: fetchBatches });
  const eligible = batches.filter(
    (b) => b.approval_status === "disetujui" && b.blockchain_status === "tercatat",
  );
  const waiting = batches.filter(
    (b) => b.approval_status !== "disetujui" || b.blockchain_status !== "tercatat",
  );
  return (
    <div>
      <PageHeader
        title="QR Code"
        desc="QR Code hanya dibuat untuk batch yang telah disetujui dan berhasil dicatat. Setiap QR mengarah ke halaman verifikasi batch tersebut."
      />
      {eligible.length === 0 && (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Belum ada batch yang tercatat.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {eligible.map((b) => (
          <QrCard key={b.id} b={b} />
        ))}
      </div>
      {waiting.length > 0 && (
        <div className="mt-8 rounded-2xl border bg-card p-5">
          <h2 className="font-semibold">Belum memenuhi syarat QR</h2>
          <ul className="mt-2 divide-y text-sm">
            {waiting.map((b) => {
              const s = batchStatus(b.approval_status, b.blockchain_status);
              return (
                <li key={b.id} className="flex justify-between py-2">
                  <span>
                    {b.products?.product_name} · <span className="font-mono">{b.batch_number}</span>
                  </span>
                  <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p className="mt-6 text-xs text-muted-foreground">
        QR Code bukan bukti tunggal keaslian fisik produk.
      </p>
    </div>
  );
}

function QrCard({ b }: { b: Awaited<ReturnType<typeof fetchBatches>>[number] }) {
  const [src, setSrc] = useState("");
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = `${window.location.origin}/verify/${b.id}`;
    setUrl(u);
    QRCode.toDataURL(u, {
      width: 512,
      margin: 2,
      color: { dark: "#1f3d33", light: "#ffffff" },
    }).then(setSrc);
  }, [b.id]);
  return (
    <div className="rounded-2xl border bg-card p-5 text-center shadow-soft">
      {src ? (
        <img src={src} alt={`QR Code batch ${b.batch_number}`} className="mx-auto h-48 w-48" />
      ) : (
        <div className="mx-auto h-48 w-48 rounded-xl bg-muted" />
      )}
      <p className="mt-3 font-semibold">{b.products?.product_name}</p>
      <p className="font-mono text-sm">{b.batch_number}</p>
      <p className="text-xs text-muted-foreground">Produksi {fmtDate(b.production_date)}</p>
      <StatusBadge tone="success" className="mt-2">
        Tercatat
      </StatusBadge>
      <div className="mt-4 flex justify-center gap-2">
        <Button asChild size="sm" variant="forest">
          <a href={src} download={`qr-${b.batch_number}.png`}>
            <Download /> Unduh
          </a>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link to="/verify/$batchId" params={{ batchId: b.id }}>
            <ExternalLink /> Buka
          </Link>
        </Button>
      </div>
      <p className="mt-2 break-all text-[10px] text-muted-foreground">{url}</p>
    </div>
  );
}
