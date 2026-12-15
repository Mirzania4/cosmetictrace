import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ShieldCheck, Sparkles, QrCode, Leaf, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/Logo";
import { StatusBadge } from "@/components/StatusBadge";
import heroImg from "@/assets/hero-skincare.jpg";
import { DEMO_MODE } from "@/lib/demo-mode";
import { searchDemoBatches } from "@/lib/demo-data";
import { DemoRolePicker } from "@/components/DemoRolePicker";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CosmeticTrace — Verifikasi Batch Skincare Lokal Indonesia" },
      {
        name: "description",
        content:
          "Pindai QR Code atau cari nomor batch untuk melihat informasi produk, analisis AI, dan status integritas data skincare lokal.",
      },
      { property: "og:title", content: "CosmeticTrace — Verifikasi Batch Skincare Lokal" },
      {
        property: "og:description",
        content: "Ketertelusuran batch skincare lokal Indonesia berbasis AI dan blockchain.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const { data: results, isFetching } = useQuery({
    queryKey: ["search", term],
    enabled: term.length >= 2,
    queryFn: async () => {
      if (DEMO_MODE) return searchDemoBatches(term);
      const { data, error } = await supabase.rpc("search_batches", { _q: term });
      if (error) throw error;
      return data;
    },
  });

  if (DEMO_MODE) return <DemoRolePicker />;

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-2 text-sm">
          <a
            href="#cari"
            className="hidden px-3 py-2 text-muted-foreground hover:text-foreground sm:inline"
          >
            Cari Produk
          </a>
          <Button asChild variant="forest" size="sm">
            <Link to="/auth">Masuk Produsen / Admin</Link>
          </Button>
        </nav>
      </header>

      <section className="bg-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-8 lg:grid-cols-2 lg:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-forest">
              <Leaf className="h-3 w-3" /> Smart City · Smart Living
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] text-forest sm:text-6xl">
              Kenali skincare lokal Anda, sampai ke batch produksinya.
            </h1>
            <p className="mt-5 max-w-lg text-muted-foreground">
              CosmeticTrace mencatat sidik data (hash SHA-256) setiap batch, menganalisis komposisi
              dengan basis pengetahuan bahan lokal, dan menyediakan QR Code verifikasi untuk
              konsumen.
            </p>
            <form
              id="cari"
              onSubmit={(e) => {
                e.preventDefault();
                setTerm(q.trim());
              }}
              className="mt-8 flex max-w-lg gap-2 rounded-full border bg-card p-1.5 shadow-soft"
            >
              <Search className="ml-3 h-5 w-5 self-center text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Nama produk atau nomor batch, mis. NS-2026-001"
                className="border-0 shadow-none focus-visible:ring-0"
                maxLength={60}
              />
              <Button type="submit" variant="forest">
                Cari
              </Button>
            </form>
            {term && (
              <div className="mt-4 max-w-lg space-y-2">
                {isFetching && <p className="text-sm text-muted-foreground">Mencari…</p>}
                {results?.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Tidak ada batch disetujui yang cocok dengan “{term}”.
                  </p>
                )}
                {results?.map((r) => (
                  <Link
                    key={r.batch_id}
                    to="/verify/$batchId"
                    params={{ batchId: r.batch_id }}
                    className="flex items-center justify-between rounded-2xl border bg-card p-4 hover:border-primary"
                  >
                    <div>
                      <p className="font-semibold">{r.product_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.brand} · {r.category} · Batch{" "}
                        <span className="font-mono">{r.batch_number}</span>
                      </p>
                    </div>
                    <StatusBadge tone={r.blockchain_status === "tercatat" ? "success" : "warning"}>
                      {r.blockchain_status === "tercatat" ? "Tercatat" : "Belum tercatat"}
                    </StatusBadge>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="relative">
            <img
              src={heroImg}
              alt="Produk skincare lokal dengan lidah buaya, kunyit, dan bengkoang"
              width={1280}
              height={1024}
              className="aspect-5/4 w-full rounded-4xl object-cover shadow-soft"
            />
            <div className="absolute -bottom-6 left-6 rounded-2xl border bg-card p-4 shadow-soft">
              <p className="flex items-center gap-2 text-sm font-semibold text-success">
                <ShieldCheck className="h-4 w-4" /> Data sesuai catatan
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">sha256 · 9f2c…e41a</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Sparkles,
              t: "Analisis AI Komposisi",
              d: "Bahan dicocokkan dengan basis pengetahuan lokal: lidah buaya, bengkoang, kunyit, kopi, minyak kelapa.",
            },
            {
              icon: ShieldCheck,
              t: "Integritas Berbasis Hash",
              d: "Data batch yang disetujui di-hash SHA-256 lalu dicatat. Setiap pemindaian menghitung ulang dan membandingkan.",
            },
            {
              icon: QrCode,
              t: "QR Code per Batch",
              d: "Setiap batch yang tercatat memiliki QR Code unik menuju halaman verifikasi publik.",
            },
          ].map((f) => (
            <div key={f.t} className="rounded-3xl border bg-card p-6 shadow-soft">
              <span className="inline-flex rounded-2xl bg-sage-soft p-3 text-forest">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-xl font-semibold">{f.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 rounded-3xl bg-forest p-8 text-forest-foreground sm:flex sm:items-center sm:justify-between">
          <div>
            <h3 className="text-2xl font-semibold">Coba verifikasi batch contoh</h3>
            <p className="mt-1 text-sm opacity-80">
              Batch NS-2026-001 adalah data contoh, bukan produk nyata.
            </p>
          </div>
          <Button asChild variant="secondary" className="mt-4 rounded-full sm:mt-0">
            <Link
              to="/verify/$batchId"
              params={{ batchId: "aaaaaaaa-0000-0000-0000-000000000001" }}
            >
              Lihat contoh <ArrowRight />
            </Link>
          </Button>
        </div>
        <p className="mt-10 text-center text-xs text-muted-foreground">
          QR Code bukan bukti tunggal keaslian fisik produk. Persetujuan admin CosmeticTrace adalah
          pemeriksaan internal aplikasi, bukan persetujuan BPOM.
        </p>
      </section>
    </div>
  );
}
