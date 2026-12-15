import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/use-auth";
import { errMsg, fetchProducts, type ProductRow } from "@/lib/queries";
import { CATEGORIES, fmtDate } from "@/lib/labels";
import { PageHeader, StatusBadge } from "@/components/StatusBadge";
import { ProductImage } from "@/components/ProductImage";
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
import { DEMO_MODE } from "@/lib/demo-mode";
import { deleteDemoProduct, saveDemoProduct } from "@/lib/demo-data";

export const Route = createFileRoute("/_authenticated/produk")({
  head: () => ({
    meta: [
      { title: "Data Produk — CosmeticTrace" },
      { name: "description", content: "Kelola data produk skincare." },
    ],
  }),
  component: ProductsPage,
});

const empty = {
  product_name: "",
  brand: "",
  category: "Moisturizer",
  description: "",
  ingredients: "",
  image_url: "",
};
function ProductsPage() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
  });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const isProducer = me?.role === "produsen";
  const canManageProducts = me?.role === "admin" || isProducer;

  const openNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (p: ProductRow) => {
    setEditing(p);
    setForm({
      product_name: p.product_name,
      brand: p.brand,
      category: p.category,
      description: p.description,
      ingredients: p.ingredients,
      image_url: p.image_url ?? "",
    });
    setOpen(true);
  };

  const save = async (): Promise<void> => {
    const f = {
      ...form,
      product_name: form.product_name.trim(),
      brand: form.brand.trim(),
      image_url: form.image_url.trim() || null,
    };
    if (f.product_name.length < 2) {
      toast.error("Nama produk minimal 2 karakter");
      return;
    }
    if (!f.brand) {
      toast.error("Merek wajib diisi");
      return;
    }
    if (!f.ingredients.trim()) {
      toast.error("Komposisi wajib diisi");
      return;
    }
    if (
      f.image_url &&
      !/^https:\/\//.test(f.image_url) &&
      !/^\/images\/products\/[a-z0-9-]+\.svg$/i.test(f.image_url)
    ) {
      toast.error("Gambar harus menggunakan URL https:// atau aset lokal /images/products/*.svg");
      return;
    }
    setBusy(true);
    try {
      if (DEMO_MODE) {
        saveDemoProduct(f, editing?.id);
      } else {
        const res = editing
          ? await supabase.from("products").update(f).eq("id", editing.id)
          : await supabase.from("products").insert({
              ...f,
              producer_id: me!.id,
              producer_name: me!.company_name || me!.full_name,
            });
        if (res.error) throw res.error;
      }
      toast.success(editing ? "Produk diperbarui" : "Produk ditambahkan");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p: ProductRow) => {
    if (!confirm(`Hapus produk "${p.product_name}" beserta seluruh batch-nya?`)) return;
    try {
      if (DEMO_MODE) {
        deleteDemoProduct(p.id);
      } else {
        const { error } = await supabase.from("products").delete().eq("id", p.id);
        if (error) throw error;
      }
      toast.success("Produk dihapus");
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["batches"] });
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Data Produk"
        desc={
          isProducer
            ? "Produk milik Anda. Produk tidak dapat diubah setelah ada batch yang disetujui."
            : "Seluruh produk yang terdaftar di CosmeticTrace."
        }
      >
        {canManageProducts && (
          <Button variant="forest" onClick={openNew}>
            <Plus /> Tambah produk
          </Button>
        )}
      </PageHeader>
      {isLoading && <p className="text-muted-foreground">Memuat…</p>}
      {!isLoading && products.length === 0 && (
        <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Belum ada produk.
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((p) => (
          <div key={p.id} className="overflow-hidden rounded-2xl border bg-card shadow-soft">
            <ProductImage
              key={`${p.id}:${p.image_url ?? ""}`}
              productName={p.product_name}
              imageUrl={p.image_url}
              loading="lazy"
              className="h-40 w-full object-cover"
            />
            <div className="p-5">
              <div className="flex items-center gap-2">
                <StatusBadge tone="info">{p.category}</StatusBadge>
              </div>
              <h3 className="mt-2 text-lg font-semibold">{p.product_name}</h3>
              <p className="text-sm text-muted-foreground">
                {p.brand} · {p.producer_name || "-"}
              </p>
              <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{p.ingredients}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                ID: <span className="font-mono">{p.id.slice(0, 8)}</span> · Dibuat{" "}
                {fmtDate(p.created_at)}
              </p>
              {canManageProducts && (
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                    <Pencil /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(p)}>
                    <Trash2 /> Hapus
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit produk" : "Tambah produk"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label>Nama produk</Label>
              <Input
                value={form.product_name}
                maxLength={120}
                onChange={(e) => setForm({ ...form, product_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Merek</Label>
                <Input
                  value={form.brand}
                  maxLength={80}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Kategori</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm({ ...form, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Deskripsi</Label>
              <Textarea
                value={form.description}
                maxLength={2000}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Komposisi (pisahkan dengan koma)</Label>
              <Textarea
                value={form.ingredients}
                maxLength={3000}
                placeholder="Aloe Vera Extract, Glycerin, Aqua"
                onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>URL atau path gambar produk</Label>
              <Input
                value={form.image_url}
                placeholder="https://… atau /images/products/…"
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="forest" onClick={save} disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
