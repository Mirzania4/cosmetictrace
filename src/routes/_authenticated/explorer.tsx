import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, Info, Wallet, Copy, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { errMsg } from "@/lib/queries";
import { fmtDateTime, verificationLabel } from "@/lib/labels";
import { PageHeader, StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEMO_MODE, getDemoRole } from "@/lib/demo-mode";
import { getDemoBlockchainRecords, verifyDemoBatch, type DemoVerifyResult } from "@/lib/demo-data";

export const Route = createFileRoute("/_authenticated/explorer")({
  beforeLoad: () => {
    if (DEMO_MODE && getDemoRole() !== "admin") throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Blockchain Explorer — CosmeticTrace" },
      { name: "description", content: "Catatan hash dan transaksi batch." },
    ],
  }),
  component: ExplorerPage,
});

function ExplorerPage() {
  const [wallet, setWallet] = useState<{ publicKey: string; balanceSol: number } | null>(null);
  const [connectingWallet, setConnectingWallet] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const { data: records = [], isLoading } = useQuery({
    queryKey: ["bc-records"],
    queryFn: async () => {
      if (DEMO_MODE) return getDemoBlockchainRecords();
      const { data, error } = await supabase
        .from("blockchain_records")
        .select("*, production_batches(batch_number, products(product_name))")
        .order("recorded_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const [results, setResults] = useState<Record<string, string>>({});

  const connectWallet = async () => {
    if (import.meta.env.SSR) return;
    setConnectingWallet(true);
    setWalletError(null);
    try {
      const { connectPhantomWallet } = await import("@/lib/solana");
      const connection = await connectPhantomWallet();
      setWallet(connection);
      toast.success("Phantom Wallet terhubung ke Solana Devnet");
    } catch (error) {
      const message = errMsg(error);
      setWallet(null);
      setWalletError(message);
      toast.error(message);
    } finally {
      setConnectingWallet(false);
    }
  };

  const copyWalletAddress = async () => {
    if (!wallet) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Fitur salin alamat tidak didukung browser ini.");
      }
      await navigator.clipboard.writeText(wallet.publicKey);
      toast.success("Public Key wallet disalin");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const verify = async (batchId: string) => {
    try {
      let st: DemoVerifyResult["status"];
      if (DEMO_MODE) {
        st = verifyDemoBatch(batchId).status;
      } else {
        const { data, error } = await supabase.rpc("verify_batch", { _batch_id: batchId });
        if (error) throw error;
        st = (data as { status: DemoVerifyResult["status"] }).status;
      }
      setResults((r) => ({ ...r, [batchId]: st }));
      const v = verificationLabel(st, DEMO_MODE);
      if (st === "sesuai") toast.success(v.label);
      else toast.error(v.label);
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Blockchain Explorer"
        desc={
          DEMO_MODE
            ? "Jelajahi catatan hash lokal dan transaksi Solana Devnet."
            : "Setiap baris adalah hash SHA-256 data batch yang dicatat setelah disetujui admin."
        }
      />
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border bg-muted/40 p-5">
          <p className="flex items-center gap-2 font-semibold">
            <Info className="h-4 w-4" /> Mode pencatatan:{" "}
            {DEMO_MODE ? "Catatan Integritas Lokal (Off-Chain)" : "Supabase"}
          </p>
          <p className="mt-1 text-sm">
            {DEMO_MODE
              ? "Data batch disimpan di browser. Catatan lokal menyimpan hash SHA-256; transaksi Solana Devnet hanya dikirim setelah ditandatangani di Phantom Wallet."
              : "Hash batch dicatat pada jaringan yang ditampilkan di setiap baris."}
          </p>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <p className="flex items-center gap-2 font-semibold">
            <Wallet className="h-4 w-4" /> Solana Devnet (Phantom Wallet)
          </p>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            {wallet
              ? "Status jaringan: Solana Devnet (Siap mencatat)"
              : connectingWallet
                ? "Memeriksa koneksi wallet dan saldo Devnet…"
                : "Status jaringan: wallet belum terhubung. Hubungkan Phantom untuk memeriksa koneksi."}
          </p>
          <Button
            className="mt-3"
            size="sm"
            variant="forest"
            onClick={connectWallet}
            disabled={connectingWallet}
          >
            <Wallet /> {connectingWallet ? "Menghubungkan…" : "Hubungkan Phantom Wallet"}
          </Button>
          {wallet && (
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span>Public Key:</span>
                <code className="font-mono">
                  {wallet.publicKey.slice(0, 4)}…{wallet.publicKey.slice(-4)}
                </code>
                <Button size="sm" variant="outline" onClick={copyWalletAddress}>
                  <Copy /> Salin
                </Button>
              </div>
              <p>
                Saldo Devnet: <b>{wallet.balanceSol.toFixed(4)} SOL</b>
              </p>
            </div>
          )}
          {walletError && (
            <p className="mt-2 text-sm text-destructive" role="alert">
              {walletError}
            </p>
          )}
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-card shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Batch</TableHead>
              <TableHead>Jaringan</TableHead>
              <TableHead>Hash SHA-256</TableHead>
              <TableHead>Transaction hash</TableHead>
              <TableHead>Waktu</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={7}>Memuat…</TableCell>
              </TableRow>
            )}
            {!isLoading && records.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  Belum ada catatan.
                </TableCell>
              </TableRow>
            )}
            {records.map((r) => {
              const res = results[r.batch_id];
              const verification = res ? verificationLabel(res, DEMO_MODE) : null;
              const transactionHash = r.transaction_hash ?? "";
              const hasValidHash = /^[\da-f]{64}$/i.test(r.data_hash);
              const isSimulation =
                r.network_mode === "demo" || transactionHash.toLowerCase().startsWith("0xsim");
              const isSolanaDevnet =
                r.network_name === "Solana Devnet" && transactionHash.length > 0 && !isSimulation;
              return (
                <TableRow key={r.id}>
                  <TableCell>
                    <p className="font-medium">{r.production_batches?.products?.product_name}</p>
                    <Link
                      to="/verify/$batchId"
                      params={{ batchId: r.batch_id }}
                      className="font-mono text-xs text-forest hover:underline"
                    >
                      {r.production_batches?.batch_number}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs">
                    {isSimulation ? (
                      <StatusBadge tone="muted">Catatan Integritas Lokal (Off-Chain)</StatusBadge>
                    ) : isSolanaDevnet ? (
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge tone="success">Solana Devnet</StatusBadge>
                        <a
                          className="inline-flex items-center gap-1 text-forest hover:underline"
                          href={`https://explorer.solana.com/tx/${transactionHash}?cluster=devnet`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Lihat transaksi <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ) : (
                      r.network_name
                    )}
                  </TableCell>
                  <TableCell
                    className="max-w-40 truncate font-mono text-xs"
                    title={hasValidHash ? r.data_hash : ""}
                  >
                    {hasValidHash ? r.data_hash : "Hash tidak tersedia"}
                  </TableCell>
                  <TableCell
                    className="max-w-40 truncate font-mono text-xs"
                    title={isSimulation ? "" : transactionHash}
                  >
                    {isSimulation ? "Tidak tersedia (catatan off-chain)" : transactionHash}
                  </TableCell>
                  <TableCell className="text-xs">{fmtDateTime(r.recorded_at)}</TableCell>
                  <TableCell>
                    <StatusBadge
                      tone={
                        r.transaction_status === "gagal"
                          ? "danger"
                          : r.transaction_status === "simulasi_tercatat"
                            ? "warning"
                            : "success"
                      }
                    >
                      {r.transaction_status === "simulasi_tercatat"
                        ? "Tercatat Lokal"
                        : r.transaction_status === "gagal"
                          ? "Gagal"
                          : "Tercatat"}
                    </StatusBadge>
                    {verification && (
                      <p className="mt-1">
                        <StatusBadge tone={verification.tone} className="text-[10px]">
                          {verification.label}
                        </StatusBadge>
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => verify(r.batch_id)}>
                      <ShieldCheck /> Verifikasi
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
