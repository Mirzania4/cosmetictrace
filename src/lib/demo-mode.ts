export type DemoRole = "admin" | "produsen";

export const DEMO_MODE = import.meta.env.DEV && import.meta.env["VITE_DEMO_MODE"] === "true";

const DEMO_ROLE_KEY = "cosmetictrace-demo-role";
export const DEMO_PRODUCER_ID = "dddddddd-dddd-dddd-dddd-dddddddddddd";
export const DEMO_ADMIN_ID = "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee";

export function getDemoRole(): DemoRole | null {
  if (!DEMO_MODE || typeof window === "undefined") return null;
  const role = window.localStorage.getItem(DEMO_ROLE_KEY);
  return role === "admin" || role === "produsen" ? role : null;
}

export function setDemoRole(role: DemoRole): void {
  if (!DEMO_MODE || typeof window === "undefined") {
    throw new Error("Fitur ini hanya tersedia pada lingkungan pengembangan lokal.");
  }
  window.localStorage.setItem(DEMO_ROLE_KEY, role);
}

export function clearDemoRole(): void {
  if (!DEMO_MODE || typeof window === "undefined") return;
  window.localStorage.removeItem(DEMO_ROLE_KEY);
}
