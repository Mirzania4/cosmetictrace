import { createFileRoute, useRouter, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getUserRole } from "@/lib/use-auth";
import { lovable } from "@/integrations/lovable/index";
import "@lovable.dev/cloud-auth-js/styles.css";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { DEMO_MODE } from "@/lib/demo-mode";

export const Route = createFileRoute("/auth")({
  beforeLoad: () => {
    if (DEMO_MODE) throw redirect({ to: "/" });
  },
  validateSearch: (search: Record<string, unknown>) => ({
    ...(typeof search["next"] === "string" ? { next: search["next"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Masuk — CosmeticTrace" },
      {
        name: "description",
        content: "Masuk atau daftar sebagai produsen skincare di CosmeticTrace.",
      },
      { property: "og:title", content: "Masuk — CosmeticTrace" },
      {
        property: "og:description",
        content: "Masuk atau daftar sebagai produsen skincare di CosmeticTrace.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const router = useRouter();
  const { next: requestedNext } = Route.useSearch();
  const returnPath = oauthReturnPath(requestedNext);
  const destination = returnPath === "/" ? "/dashboard" : returnPath;
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth
      .getSession()
      .then(async ({ data: sessionData, error: sessionError }) => {
        if (sessionError) throw sessionError;
        if (!sessionData.session) return null;

        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) return null;
        const role = await getUserRole(data.user.id);
        if (!active) return;
        if (!role) {
          toast.error("Akun Anda belum memiliki peran CosmeticTrace.");
          return;
        }
        router.history.push(destination);
        return role;
      })
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : "Gagal memeriksa sesi.");
      });
    return () => {
      active = false;
    };
  }, [destination, router]);

  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const normalizedEmail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      toast.error("Email tidak valid");
      return;
    }
    if (!password) {
      toast.error("Kata sandi wajib diisi");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      toast.error("Kata sandi minimal 8 karakter");
      return;
    }
    if (mode === "signup" && name.trim().length < 2) {
      toast.error("Nama wajib diisi");
      return;
    }

    setBusy(true);
    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) {
          toast.error(
            error.message === "Invalid login credentials"
              ? "Email belum terdaftar atau kata sandi salah."
              : error.message,
          );
          return;
        }

        const role = await getUserRole(data.user.id);
        if (!role) {
          toast.error("Akun Anda belum memiliki peran CosmeticTrace.");
          return;
        }
        toast.success(
          role === "admin"
            ? "Berhasil masuk sebagai Admin CosmeticTrace."
            : "Berhasil masuk sebagai Produsen.",
        );
        router.history.push(destination);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: new URL(destination, window.location.origin).href,
            data: { full_name: name.trim(), company_name: company.trim() },
          },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        if (!data.session) {
          setSent(true);
          return;
        }
        if (!data.user) {
          toast.error("Akun dibuat, tetapi data pengguna tidak tersedia.");
          return;
        }

        const role = await getUserRole(data.user.id);
        if (!role) {
          toast.error(
            "Akun berhasil dibuat, tetapi belum memiliki peran. Hubungi pengelola sistem.",
          );
          return;
        }
        toast.success("Akun berhasil dibuat.");
        router.history.push(destination);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan saat autentikasi.");
    } finally {
      setBusy(false);
    }
  };

  const oauth = async (provider: "google" | "lovable") => {
    const isLocalDevelopmentHost = ["localhost", "127.0.0.1", "::1"].includes(
      window.location.hostname,
    );
    if (provider === "lovable" && isLocalDevelopmentHost) {
      toast.error(
        "Login Lovable hanya tersedia pada preview Lovable. Untuk menjalankan lokal, gunakan Google atau email dan kata sandi.",
      );
      return;
    }

    setBusy(true);
    try {
      const redirectUri = new URL(destination, window.location.origin).href;
      if (provider === "google") {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: redirectUri },
        });
        if (error) toast.error(error.message);
        return;
      }

      const res = await lovable.auth.signInWithOAuth(provider, { redirect_uri: redirectUri });
      if (res.error) {
        toast.error(res.error.message ?? "Gagal masuk");
        return;
      }
      if (res.redirected) return;

      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!data.user) {
        toast.error("Sesi Lovable tidak menghasilkan pengguna.");
        return;
      }

      const role = await getUserRole(data.user.id);
      if (!role) {
        toast.error("Akun Anda belum memiliki peran CosmeticTrace.");
        return;
      }
      toast.success(
        role === "admin"
          ? "Berhasil masuk sebagai Admin CosmeticTrace."
          : "Berhasil masuk sebagai Produsen.",
      );
      router.history.push(destination);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memulai proses masuk.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-hero lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-forest p-12 text-forest-foreground lg:flex">
        <Link to="/">
          <Logo inverted />
        </Link>
        <div>
          <h2 className="text-4xl font-semibold leading-tight">
            Transparansi setiap batch, dari pabrik ke tangan konsumen.
          </h2>
          <p className="mt-4 max-w-md opacity-80">
            Kelola produk, ajukan batch, dan dapatkan QR Code verifikasi yang terhubung dengan
            catatan integritas data.
          </p>
        </div>
        <p className="text-xs opacity-60">Proyek UTS Praktikum — Smart City · Smart Living</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-3xl border bg-card p-8 shadow-soft">
          <div className="lg:hidden mb-6">
            <Link to="/">
              <Logo />
            </Link>
          </div>
          {sent ? (
            <div className="space-y-3 text-center">
              <h1 className="text-2xl font-semibold">Cek email Anda</h1>
              <p className="text-sm text-muted-foreground">
                Kami mengirim tautan konfirmasi ke <b>{email}</b>. Klik tautan tersebut untuk
                mengaktifkan akun.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSent(false);
                  setMode("login");
                }}
              >
                Kembali ke masuk
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold">
                {mode === "login" ? "Masuk" : "Daftar Produsen"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "login"
                  ? "Masuk ke dashboard CosmeticTrace."
                  : "Buat akun untuk mengelola produk dan batch."}
              </p>
              <form onSubmit={submit} className="mt-6 space-y-4">
                {mode === "signup" && (
                  <>
                    <div className="space-y-1.5">
                      <Label>Nama lengkap</Label>
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={100}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Nama perusahaan / merek</Label>
                      <Input
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        maxLength={120}
                        required
                      />
                    </div>
                  </>
                )}
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Kata sandi</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={mode === "signup" ? 8 : undefined}
                  />
                </div>
                <Button type="submit" variant="forest" className="w-full" disabled={busy}>
                  {busy ? "Memproses…" : mode === "login" ? "Masuk" : "Daftar"}
                </Button>
              </form>
              <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                atau
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => oauth("google")}
                  disabled={busy}
                >
                  Lanjutkan dengan Google
                </Button>
                <button
                  type="button"
                  className="lovable-auth-button w-full"
                  onClick={() => oauth("lovable")}
                  disabled={busy}
                >
                  Continue with Lovable
                </button>
              </div>
              <p className="mt-6 text-center text-sm text-muted-foreground">
                {mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
                <button
                  className="font-semibold text-forest hover:underline"
                  onClick={() => setMode(mode === "login" ? "signup" : "login")}
                >
                  {mode === "login" ? "Daftar" : "Masuk"}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
