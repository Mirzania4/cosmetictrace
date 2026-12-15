import { Link } from "@tanstack/react-router";
import { LayoutDashboard, Package, Layers, Blocks, QrCode, Settings, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/use-auth";
import { clearDemoRole, DEMO_MODE, getDemoRole, setDemoRole } from "@/lib/demo-mode";
import { Logo } from "./Logo";
import { TanyaAI } from "./TanyaAI";
import { toast } from "sonner";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/produk", label: "Data Produk", icon: Package },
  { to: "/batch", label: "Batch Produksi", icon: Layers },
  { to: "/explorer", label: "Blockchain Explorer", icon: Blocks },
  { to: "/qr", label: "QR Code", icon: QrCode },
  { to: "/pengaturan", label: "Pengaturan", icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data: me } = useMe();
  const demoRole = DEMO_MODE ? getDemoRole() : null;
  const role = demoRole ?? me?.role;
  const visibleNav = NAV.filter((item) => item.to !== "/explorer" || role === "admin");

  const leaveDemo = () => {
    try {
      clearDemoRole();
      window.location.assign("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal keluar.");
    }
  };

  const switchDemoRole = () => {
    if (!demoRole) return;
    try {
      setDemoRole(demoRole === "admin" ? "produsen" : "admin");
      window.location.assign("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal berpindah peran.");
    }
  };

  const signOut = async () => {
    if (DEMO_MODE) {
      leaveDemo();
      return;
    }
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Anda telah keluar.");
  };
  return (
    <div className="min-h-screen bg-background lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-sidebar p-4 text-sidebar-foreground lg:flex lg:sticky lg:top-0 lg:h-screen">
        <Link to="/" className="px-2 py-3">
          <Logo inverted />
        </Link>
        <nav className="mt-6 flex flex-1 flex-col gap-1">
          {visibleNav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent"
              activeProps={{
                className:
                  "bg-sidebar-primary text-sidebar-primary-foreground font-semibold hover:bg-sidebar-primary",
              }}
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="rounded-xl bg-sidebar-accent p-3 text-xs">
          <p className="truncate font-semibold">{me?.full_name || me?.email}</p>
          <p className="opacity-75">
            {role === "admin" ? "Admin CosmeticTrace" : role === "produsen" ? "Produsen" : "…"}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO_MODE && (
              <button
                onClick={switchDemoRole}
                className="rounded-full border px-2 py-1 opacity-90 hover:opacity-100"
              >
                Pindah ke {demoRole === "admin" ? "Produsen" : "Admin"}
              </button>
            )}
            <button
              onClick={signOut}
              className="inline-flex items-center gap-1 opacity-90 hover:opacity-100"
            >
              <LogOut className="h-3 w-3" /> Keluar
            </button>
          </div>
        </div>
      </aside>
      <div className="sticky top-0 z-20 border-b bg-sidebar text-sidebar-foreground lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Logo inverted />
          <div className="flex items-center gap-2">
            {DEMO_MODE && (
              <button
                onClick={switchDemoRole}
                className="rounded-full border px-2 py-1 text-[11px]"
              >
                Pindah ke {demoRole === "admin" ? "Produsen" : "Admin"}
              </button>
            )}
            <button onClick={signOut} className="text-xs" aria-label="Keluar">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2">
          {visibleNav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="whitespace-nowrap rounded-full px-3 py-1 text-xs"
              activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
      <main className="flex-1 px-4 py-6 sm:px-8 lg:py-10">{children}</main>
      {(role === "admin" || role === "produsen") && <TanyaAI />}
    </div>
  );
}
