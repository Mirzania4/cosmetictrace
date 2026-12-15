import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Send, Pencil, Trash2, Check, X, Blocks } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/use-auth";
import { errMsg, fetchBatches, fetchProducts, type BatchRow } from "@/lib/queries";
import { batchStatus, fmtDate } from "@/lib/labels";
import { PageHeader, StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEMO_MODE } from "@/lib/demo-mode";
import {
  deleteDemoBatch,
  recordDemoBatch,
  reviewDemoBatch,
  saveDemoBatch,
  submitDemoBatch,
} from "@/lib/demo-data";

export const Route = createFileRoute("/_authenticated/batch")({
  head: () => ({
    meta: [
      { title: "Batch Produksi — CosmeticTrace" },
      { name: "description", content: "Kelola dan periksa batch produksi." },
    ],
  }),
  component: BatchPage,
});

const empty = {
  product_id: "",
  batch_number: "",
  production_date: "",
  expiry_date: "",
  ingredients_snapshot: "",
};

function BatchPage() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const isAdmin = me?.role === "admin";
  const { data: batches = [], isLoading } = useQuery({
    queryKey: ["batches"],
    queryFn: fetchBatches,
  });
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const [filter, setFilter] = useState("semua");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BatchRow | null>(null);
  const [form, setForm] = useState(empty);
  const [review, setReview] = useState<{ b: BatchRow; decision: "disetujui" | "ditolak" } | null>(
    null,
  );
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["batches"] });
    qc.invalidateQueries({ queryKey: ["approval-logs"] });
    qc.invalidateQueries({ queryKey: ["bc-records"] });
    qc.invalidateQueries({ queryKey: ["bc-count"] });
  };

  const openNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (b: BatchRow) => {
    setEditing(b);
    setForm({
      product_id: b.product_id,
      batch_number: b.batch_number,
      production_date: b.production_date,
      expiry_date: b.expiry_date,
      ingredients_snapshot: b.ingredients_snapshot,
    });
    setOpen(true);
  };

  const save = async (submit: boolean): Promise<void> => {
    const f = {
      ...form,
      batch_number: form.batch_number.trim().toUpperCase(),
      ingredients_snapshot: form.ingredients_snapshot.trim(),
    };
    if (!f.product_id) {
      toast.error("Pilih produk");
      return;
    }
    if (!/^[A-Z0-9-]{2,40}$/.test(f.batch_number)) {
      toast.error("Nomor batch hanya huruf, angka, dan tanda hubung");
      return;
    }
    if (!f.production_date || !f.expiry_date) {
      toast.error("Tanggal produksi dan kedaluwarsa wajib diisi");
      return;
    }
    if (f.expiry_date <= f.production_date) {
      toast.error("Tanggal kedaluwarsa harus setelah tanggal produksi");
      return;
    }
    if (!f.ingredients_snapshot) {
      toast.error("Komposisi wajib diisi");
      return;
    }
    setBusy(true);
    const payload = { ...f, approval_status: submit ? "menunggu" : "draft", rejection_note: null };
    try {
      if (DEMO_MODE) {
        saveDemoBatch(payload, editing?.id);
      } else {
        const res = editing
          ? await supabase.from("production_batches").update(payload).eq("id", editing.id)
          : await supabase.from("production_batches").insert(payload);
        if (res.error) throw res.error;
      }
      toast.success(submit ? "Batch diajukan ke admin" : "Batch disimpan sebagai draft");
      setOpen(false);
      refresh();
    } catch (error) {
      const message = errMsg(error);
      toast.error(
        message.includes("Nomor batch")
          ? message
          : message.includes("23505")
            ? "Nomor batch sudah digunakan untuk produk ini"
            : message,
      );
    } finally {
      setBusy(false);
    }
  };

  const submitDraft = async (b: BatchRow) => {
    try {
      if (DEMO_MODE) {
        submitDemoBatch(b.id);
      } else {
        const { error } = await supabase
          .from("production_batches")
          .update({ approval_status: "menunggu", rejection_note: null })
          .eq("id", b.id);
        if (error) throw error;
      }
      toast.success("Batch diajukan");
      refresh();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };
  const remove = async (b: BatchRow) => {
    if (!confirm(`Hapus batch ${b.batch_number}?`)) return;
    try {
      if (DEMO_MODE) {
        deleteDemoBatch(b.id);
      } else {
        const { error } = await supabase.from("production_batches").delete().eq("id", b.id);
        if (error) throw error;
      }
      refresh();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };
  const doReview = async (): Promise<void> => {
    if (!review) return;
    if (review.decision === "ditolak" && !notes.trim()) {
      toast.error("Alasan penolakan wajib diisi");
      return;
    }
    setBusy(true);
    try {
      if (DEMO_MODE) {
        reviewDemoBatch(review.b.id, review.decision, notes.trim());
      } else {
        const { error } = await supabase.rpc("review_batch", {
          _batch_id: review.b.id,
          _decision: review.decision,
          _notes: notes.trim(),
        });
        if (error) throw error;
      }
      toast.success(review.decision === "disetujui" ? "Batch disetujui" : "Batch ditolak");
      setReview(null);
      setNotes("");
      refresh();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };
  const record = async (b: BatchRow, useSolana = false) => {
    setBusy(true);
    try {
      if (DEMO_MODE) {
        const product = b.products;
        if (!product)
          throw new Error("Informasi produk batch tidak tersedia untuk menghitung hash.");
        const { computeBatchSha256, recordHashToSolanaDevnet } = await import("@/lib/solana");
        const sha256Hash = await computeBatchSha256({
          product_name: product.product_name,
          brand: product.brand,
          batch_number: b.batch_number,
          production_date: b.production_date,
          expiry_date: b.expiry_date,
          ingredients_snapshot: b.ingredients_snapshot,
        });

        if (useSolana) {
          const transaction = await recordHashToSolanaDevnet(b.batch_number, sha256Hash);
          recordDemoBatch(b.id, sha256Hash, {
            txHash: transaction.txHash,
            network: transaction.network,
            explorerUrl: transaction.explorerUrl,
          });
          toast.success("Hash SHA-256 berhasil dicatat ke Solana Devnet");
        } else {
          recordDemoBatch(b.id, sha256Hash);
          toast.success("Hash SHA-256 berhasil dicatat secara lokal");
        }
      } else {
        const { error } = await supabase.rpc("record_batch_demo", { _batch_id: b.id });
        if (error) throw error;
        toast.success("Pencatatan berhasil");
      }
      refresh();
    } catch (error) {
      const message = errMsg(error);
      const normalizedMessage = message.toLowerCase();
      if (
        useSolana &&
        (normalizedMessage.includes("user rejected") ||
          normalizedMessage.includes("user denied") ||
          normalizedMessage.includes("user cancelled") ||
          normalizedMessage.includes("user canceled") ||
          normalizedMessage.includes("declined"))
      ) {
        toast.error("Transaksi dibatalkan melalui Phantom Wallet.");
      } else if (
        useSolana &&
        (normalizedMessage.includes("insufficient") ||
          normalizedMessage.includes("attempt to debit") ||
          normalizedMessage.includes("insufficient funds"))
      ) {
        toast.error("Saldo SOL Devnet tidak cukup untuk membayar biaya transaksi.");
      } else {
        toast.error(`Pencatatan gagal: ${message}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const shown = batches.filter(
    (b) =>
      filter === "semua" ||
      b.approval_status === filter ||
      (filter === "tercatat" && b.blockchain_status === "tercatat"),
  );
  const myProducts = products.filter((p) => p.producer_id === me?.id);

  return (
    <div>
      <PageHeader
        title="Batch Produksi"
        desc={
          isAdmin
            ? DEMO_MODE
              ? "Tinjau pengajuan batch, setujui atau tolak, lalu catat hash secara lokal atau ke Solana Devnet."
              : "Periksa kelengkapan data, setujui atau tolak pengajuan, lalu catat hash ke blockchain."
            : "Tambahkan batch, simpan sebagai draft, lalu ajukan ke admin untuk diperiksa."
        }
      >
        <div className="flex gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="menunggu">Menunggu Persetujuan</SelectItem>
              <SelectItem value="disetujui">Disetujui</SelectItem>
              <SelectItem value="tercatat">Tercatat</SelectItem>
              <SelectItem value="ditolak">Ditolak</SelectItem>
            </SelectContent>
          </Select>
          {!isAdmin && (
            <Button variant="forest" onClick={openNew} disabled={myProducts.length === 0}>
              <Plus /> Tambah batch
            </Button>
          )}
        </div>
      </PageHeader>
      {!isAdmin && myProducts.length === 0 && (
        <p className="mb-4 rounded-xl bg-sage-soft p-3 text-sm">
          Tambahkan produk terlebih dahulu di halaman Data Produk.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border bg-card shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produk</TableHead>
              <TableHead>No. Batch</TableHead>
              <TableHead>Produksi</TableHead>
              <TableHead>Kedaluwarsa</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6}>Memuat…</TableCell>
              </TableRow>
            )}
            {!isLoading && shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  Tidak ada batch.
                </TableCell>
              </TableRow>
            )}
            {shown.map((b) => {
              const s = batchStatus(b.approval_status, b.blockchain_status);
              const editable =
                !isAdmin && (b.approval_status === "draft" || b.approval_status === "ditolak");
              return (
                <TableRow key={b.id}>
                  <TableCell>
                    <p className="font-medium">{b.products?.product_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.products?.brand}
                      {isAdmin && ` · ${b.products?.producer_name}`}
                    </p>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {b.batch_number}
                    <p className="text-[10px] text-muted-foreground">{b.id.slice(0, 8)}</p>
                  </TableCell>
                  <TableCell>{fmtDate(b.production_date)}</TableCell>
                  <TableCell>{fmtDate(b.expiry_date)}</TableCell>
                  <TableCell>
                    <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                    {b.rejection_note && (
                      <p className="mt-1 max-w-48 text-xs text-destructive">
                        Alasan: {b.rejection_note}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {editable && (
                        <Button size="sm" variant="outline" onClick={() => openEdit(b)}>
                          <Pencil />
                        </Button>
                      )}
                      {editable && (
                        <Button size="sm" variant="secondary" onClick={() => submitDraft(b)}>
                          <Send /> Ajukan
                        </Button>
                      )}
                      {editable && (
                        <Button size="sm" variant="ghost" onClick={() => remove(b)}>
                          <Trash2 />
                        </Button>
                      )}
                      {isAdmin && b.approval_status === "menunggu" && (
                        <>
                          <Button
                            size="sm"
                            variant="forest"
                            onClick={() => {
                              setNotes("");
                              setReview({ b, decision: "disetujui" });
                            }}
                          >
                            <Check /> Setujui
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setNotes("");
                              setReview({ b, decision: "ditolak" });
                            }}
                          >
                            <X /> Tolak
                          </Button>
                        </>
                      )}
                      {isAdmin &&
                        b.approval_status === "disetujui" &&
                        b.blockchain_status !== "tercatat" &&
                        (DEMO_MODE ? (
                          <>
                            <Button
                              size="sm"
                              variant="forest"
                              onClick={() => record(b, true)}
                              disabled={busy}
                            >
                              <Blocks /> Catat ke Solana Devnet
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => record(b)}
                              disabled={busy}
                            >
                              Catat Lokal
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            variant="forest"
                            onClick={() => record(b)}
                            disabled={busy}
                          >
                            <Blocks /> Hash &amp; catat
                          </Button>
                        ))}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit batch" : "Tambah batch"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label>Produk</Label>
              <Select
                value={form.product_id}
                onValueChange={(v) =>
                  setForm({
                    ...form,
                    product_id: v,
                    ingredients_snapshot:
                      form.ingredients_snapshot ||
                      myProducts.find((p) => p.id === v)?.ingredients ||
                      "",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih produk" />
                </SelectTrigger>
                <SelectContent>
                  {myProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.product_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Nomor batch</Label>
              <Input
                value={form.batch_number}
                maxLength={40}
                placeholder="NS-2026-001"
                onChange={(e) => setForm({ ...form, batch_number: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Tanggal produksi</Label>
                <Input
                  type="date"
                  value={form.production_date}
                  onChange={(e) => setForm({ ...form, production_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tanggal kedaluwarsa</Label>
                <Input
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Komposisi batch</Label>
              <Textarea
                value={form.ingredients_snapshot}
                maxLength={3000}
                onChange={(e) => setForm({ ...form, ingredients_snapshot: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => save(false)} disabled={busy}>
              Simpan draft
            </Button>
            <Button variant="forest" onClick={() => save(true)} disabled={busy}>
              <Send /> Ajukan ke admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!review} onOpenChange={(o) => !o && setReview(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {review?.decision === "disetujui" ? "Setujui batch" : "Tolak batch"}{" "}
              {review?.b.batch_number}
            </DialogTitle>
          </DialogHeader>
          {review && (
            <div className="space-y-3 text-sm">
              <div className="rounded-xl bg-muted p-3">
                <p>
                  <b>{review.b.products?.product_name}</b> · {review.b.products?.brand}
                </p>
                <p>
                  Produksi {fmtDate(review.b.production_date)} · Kedaluwarsa{" "}
                  {fmtDate(review.b.expiry_date)}
                </p>
                <p className="mt-1 text-xs">{review.b.ingredients_snapshot}</p>
              </div>
              <div className="space-y-1.5">
                <Label>
                  {review.decision === "ditolak"
                    ? "Alasan penolakan (wajib)"
                    : "Catatan (opsional)"}
                </Label>
                <Textarea
                  value={notes}
                  maxLength={500}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Persetujuan ini adalah pemeriksaan internal CosmeticTrace, bukan persetujuan BPOM.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button
              variant={review?.decision === "ditolak" ? "destructive" : "forest"}
              onClick={doReview}
              disabled={busy}
            >
              Konfirmasi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
