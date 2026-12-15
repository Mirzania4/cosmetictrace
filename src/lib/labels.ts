export const CATEGORIES = [
  "Facial Wash",
  "Toner",
  "Serum",
  "Moisturizer",
  "Sunscreen",
  "Essence",
] as const;

export type ApprovalStatus = "draft" | "menunggu" | "disetujui" | "ditolak";
export type ChainStatus = "belum" | "menunggu_pencatatan" | "tercatat" | "gagal";

/** Combined batch status shown to users, derived from approval + blockchain status. */
export function batchStatus(approval: string, chain: string): { label: string; tone: Tone } {
  if (approval === "draft") return { label: "Draft", tone: "muted" };
  if (approval === "menunggu") return { label: "Menunggu Persetujuan", tone: "warning" };
  if (approval === "ditolak") return { label: "Ditolak", tone: "danger" };
  if (chain === "tercatat") return { label: "Tercatat", tone: "success" };
  if (chain === "gagal") return { label: "Pencatatan Gagal", tone: "danger" };
  if (chain === "menunggu_pencatatan")
    return { label: "Menunggu Pencatatan Blockchain", tone: "info" };
  return { label: "Disetujui", tone: "info" };
}

export type Tone = "muted" | "warning" | "danger" | "success" | "info";

export const VERIFY_LABEL: Record<string, { label: string; tone: Tone }> = {
  sesuai: { label: "DATA SESUAI DENGAN CATATAN BLOCKCHAIN", tone: "success" },
  tidak_sesuai: { label: "DATA TIDAK SESUAI DENGAN CATATAN BLOCKCHAIN", tone: "danger" },
  belum_tercatat: { label: "Data belum tercatat pada blockchain", tone: "warning" },
  tidak_ditemukan: { label: "Data tidak ditemukan", tone: "muted" },
};

export function verificationLabel(status: string, demoMode = false) {
  const result = VERIFY_LABEL[status] ?? { label: "Data tidak ditemukan", tone: "muted" as const };
  if (!demoMode) return result;
  const labels: Record<string, string> = {
    sesuai: "DATA SESUAI DENGAN CATATAN LOKAL",
    tidak_sesuai: "DATA BERBEDA DARI CATATAN LOKAL",
    belum_tercatat: "Data belum memiliki catatan lokal",
    tidak_ditemukan: "Data tidak ditemukan",
  };
  return { ...result, label: labels[status] ?? result.label };
}

export const AI_DISCLAIMER =
  "Hasil analisis AI merupakan informasi pendukung berdasarkan basis pengetahuan yang tersedia dan bukan pengganti pemeriksaan laboratorium, penilaian tenaga profesional, atau verifikasi resmi BPOM.";

export function splitIngredients(text: string): string[] {
  return text
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function fmtDate(d: string | null | undefined) {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
export function fmtDateTime(d: string | null | undefined) {
  if (!d) return "-";
  return new Date(d).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}
