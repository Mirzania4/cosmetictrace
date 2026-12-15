import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEMO_ADMIN_ID, DEMO_MODE, DEMO_PRODUCER_ID, getDemoRole } from "@/lib/demo-mode";

export type UserRole = "admin" | "produsen";
export type Me = {
  id: string;
  email: string;
  full_name: string;
  company_name: string;
  role: UserRole | null;
};

export async function getUserRole(userId: string): Promise<UserRole | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.role ?? null;
}

export function useMe() {
  return useQuery({
    queryKey: ["me", DEMO_MODE ? getDemoRole() : "supabase"],
    queryFn: async (): Promise<Me | null> => {
      if (DEMO_MODE) {
        const role = getDemoRole();
        if (!role) return null;
        return {
          id: role === "admin" ? DEMO_ADMIN_ID : DEMO_PRODUCER_ID,
          email: role === "admin" ? "admin@local.invalid" : "produsen@local.invalid",
          full_name: role === "admin" ? "Administrator" : "Produsen Skincare",
          company_name: "CosmeticTrace Indonesia",
          role,
        };
      }
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) return null;

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) return null;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) return null;

      return {
        id: user.id,
        email: user.email ?? profile.email,
        full_name: profile.full_name,
        company_name: profile.company_name,
        role: profile.role,
      };
    },
  });
}
