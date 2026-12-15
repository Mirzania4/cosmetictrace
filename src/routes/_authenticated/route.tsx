import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getUserRole } from "@/lib/use-auth";
import { AppShell } from "@/components/AppShell";
import { DEMO_MODE, getDemoRole } from "@/lib/demo-mode";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    if (DEMO_MODE) {
      const role = getDemoRole();
      if (!role) throw redirect({ to: "/" });
      return { role };
    }
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) {
      throw redirect({ to: "/auth", search: { next: location.href } });
    }

    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!data.user) {
      throw redirect({ to: "/auth", search: { next: location.href } });
    }
    return { role: await getUserRole(data.user.id) };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { role } = Route.useRouteContext();
  if (!role) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold">Akses belum tersedia</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Akun Anda belum memiliki peran CosmeticTrace. Hubungi pengelola sistem untuk meminta
            akses.
          </p>
        </div>
      </main>
    );
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
