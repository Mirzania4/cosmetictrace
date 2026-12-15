import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/use-auth";
import { errMsg } from "@/lib/queries";
import { PageHeader, StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearDemoRole, DEMO_MODE } from "@/lib/demo-mode";

export const Route = createFileRoute("/_authenticated/pengaturan")({
  head: () => ({
    meta: [
      { title: "Pengaturan — CosmeticTrace" },
      { name: "description", content: "Pengaturan profil akun." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  useEffect(() => {
    if (me) {
      setName(me.full_name);
      setCompany(me.company_name);
    }
  }, [me]);

  const save = async (): Promise<void> => {
    if (name.trim().length < 2) {
      toast.error("Nama minimal 2 karakter");
      return;
    }
    if (DEMO_MODE) {
      toast.info("Perubahan profil tidak dapat disimpan pada sesi ini.");
      return;
    }
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name.trim(), company_name: company.trim() })
      .eq("id", me!.id);
    if (error) {
      toast.error(errMsg(error));
      return;
    }
    toast.success("Profil disimpan");
    qc.invalidateQueries({ queryKey: ["me"] });
  };

  return (
    <div className="max-w-xl">
      <PageHeader title="Pengaturan" desc="Kelola profil akun Anda." />
      <div className="space-y-4 rounded-2xl border bg-card p-6 shadow-soft">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{me?.email}</span>
          <StatusBadge tone="info">
            {me?.role === "admin" ? "Admin CosmeticTrace" : "Produsen"}
          </StatusBadge>
        </div>
        <div className="space-y-1.5">
          <Label>Nama lengkap</Label>
          <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Nama perusahaan / merek</Label>
          <Input value={company} maxLength={120} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <Button variant="forest" onClick={save} disabled={DEMO_MODE}>
            Simpan
          </Button>
          <Button
            variant="outline"
            onClick={async (): Promise<void> => {
              if (DEMO_MODE) {
                clearDemoRole();
                window.location.assign("/");
                return;
              }
              const { error } = await supabase.auth.signOut({ scope: "local" });
              if (error) {
                toast.error(error.message);
                return;
              }
              toast.success("Anda telah keluar.");
            }}
          >
            Keluar
          </Button>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Admin CosmeticTrace adalah pengelola sistem, bukan petugas resmi BPOM.
      </p>
    </div>
  );
}
