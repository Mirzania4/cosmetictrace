import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownText } from "@/components/MarkdownText";

type CekKeaslianAgentProps = {
  defaultTxSignature?: string;
  defaultSha256Hash?: string;
  defaultBatchNumber?: string;
  defaultBatchIngredients?: string;
};

const ENDPOINT = "http://127.0.0.1:3001/api/agent";
const SUGGESTED_QUESTIONS = [
  "Apakah catatan batch ini valid di Solana Devnet?",
  "Siapa pencatatnya dan kapan dicatat?",
  "Apa batas verifikasi & izin BPOM-nya?",
];
const SERVER_NOT_RUNNING_MESSAGE =
  "Server AI belum jalan. Pastikan npm run server sudah dijalankan di terminal.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function ThinkingRobot() {
  return (
    <div
      className="flex flex-col items-center gap-3 rounded-xl border border-sage/40 bg-sage-soft p-5 text-center sm:flex-row sm:text-left"
      role="status"
      aria-live="polite"
    >
      <svg
        viewBox="0 0 120 112"
        className="h-24 w-24 shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M60 17V9" stroke="#315B45" strokeWidth="4" strokeLinecap="round" />
        <circle cx="60" cy="7" r="5" className="animate-pulse" fill="#91A98B" />
        <rect
          x="22"
          y="25"
          width="76"
          height="62"
          rx="20"
          fill="#E8E3D5"
          stroke="#315B45"
          strokeWidth="4"
        />
        <path
          d="M22 48H14a6 6 0 0 0-6 6v8a6 6 0 0 0 6 6h8"
          fill="#91A98B"
          stroke="#315B45"
          strokeWidth="4"
        />
        <path
          d="M98 48h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6h-8"
          fill="#91A98B"
          stroke="#315B45"
          strokeWidth="4"
        />
        <rect
          x="34"
          y="42"
          width="15"
          height="18"
          rx="7.5"
          className="animate-pulse"
          fill="#315B45"
        />
        <rect
          x="71"
          y="42"
          width="15"
          height="18"
          rx="7.5"
          className="animate-pulse"
          fill="#315B45"
        />
        <path
          d="M48 72c3 4 7 6 12 6s9-2 12-6"
          stroke="#315B45"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M39 88v7m42-7v7" stroke="#315B45" strokeWidth="4" strokeLinecap="round" />
        <rect
          x="31"
          y="94"
          width="58"
          height="13"
          rx="6.5"
          fill="#91A98B"
          stroke="#315B45"
          strokeWidth="3"
        />
        <path
          d="M89 18h16a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5h-5l-6 5v-5h-5a5 5 0 0 1-5-5V23a5 5 0 0 1 5-5Z"
          fill="#FFFDF7"
          stroke="#315B45"
          strokeWidth="3"
        />
        <circle cx="94" cy="28" r="2" fill="#315B45" className="animate-bounce" />
        <circle
          cx="100"
          cy="28"
          r="2"
          fill="#315B45"
          className="animate-bounce [animation-delay:150ms]"
        />
        <circle
          cx="106"
          cy="28"
          r="2"
          fill="#315B45"
          className="animate-bounce [animation-delay:300ms]"
        />
      </svg>
      <p className="text-sm font-medium leading-relaxed text-forest">
        AI Agent sedang menyiapkan jawaban...
      </p>
    </div>
  );
}

export function CekKeaslianAgent({
  defaultTxSignature = "",
  defaultSha256Hash = "",
  defaultBatchNumber = "",
  defaultBatchIngredients = "",
}: CekKeaslianAgentProps) {
  const [txSignature, setTxSignature] = useState(defaultTxSignature);
  const [sha256Hash, setSha256Hash] = useState(defaultSha256Hash);
  const [batchNumber, setBatchNumber] = useState(defaultBatchNumber);
  const [pertanyaan, setPertanyaan] = useState("");
  const [jawaban, setJawaban] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const hasDefaults = Boolean(
    defaultTxSignature.trim() || defaultSha256Hash.trim() || defaultBatchNumber.trim(),
  );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pertanyaan.trim() || loading) return;

    setLoading(true);
    setJawaban("");
    setError("");

    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pertanyaan: pertanyaan.trim(),
          txSignature: txSignature.trim(),
          sha256Hash: sha256Hash.trim(),
          batchNumber: batchNumber.trim(),
          batchIngredients: defaultBatchIngredients,
        }),
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error(SERVER_NOT_RUNNING_MESSAGE);
      }

      if (isRecord(payload) && typeof payload["error"] === "string") {
        setError(payload["error"]);
        return;
      }
      if (!response.ok) {
        setError(`Permintaan gagal (${response.status}). Silakan coba lagi.`);
        return;
      }
      if (!isRecord(payload) || typeof payload["jawaban"] !== "string") {
        setError("Respons server tidak memuat jawaban AI Agent.");
        return;
      }

      setJawaban(payload["jawaban"]);
    } catch (requestError) {
      setError(
        requestError instanceof Error && requestError.message === SERVER_NOT_RUNNING_MESSAGE
          ? requestError.message
          : SERVER_NOT_RUNNING_MESSAGE,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-soft">
      <h2 className="text-lg font-semibold text-forest">Cek Bukti Batch dengan AI Agent</h2>
      {!hasDefaults && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="agent-batch-number" className="mb-1 block text-xs font-medium">
              Nomor batch (opsional)
            </label>
            <Input
              id="agent-batch-number"
              value={batchNumber}
              onChange={(event) => setBatchNumber(event.target.value)}
              maxLength={120}
              placeholder="Contoh: NS-2026-001"
            />
          </div>
          <div>
            <label htmlFor="agent-sha256-hash" className="mb-1 block text-xs font-medium">
              Hash SHA-256 (opsional)
            </label>
            <Input
              id="agent-sha256-hash"
              value={sha256Hash}
              onChange={(event) => setSha256Hash(event.target.value)}
              maxLength={64}
              placeholder="64 karakter hexadecimal"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="agent-tx-signature" className="mb-1 block text-xs font-medium">
              Signature transaksi Solana (opsional)
            </label>
            <Input
              id="agent-tx-signature"
              value={txSignature}
              onChange={(event) => setTxSignature(event.target.value)}
              maxLength={128}
              placeholder="Tempel signature transaksi Devnet"
            />
          </div>
        </div>
      )}

      <form className="mt-4 space-y-3" onSubmit={submit}>
        <div className="space-y-2">
          <label htmlFor="agent-question" className="block text-sm font-medium">
            Pertanyaan
          </label>
          <Textarea
            id="agent-question"
            value={pertanyaan}
            onChange={(event) => setPertanyaan(event.target.value)}
            maxLength={500}
            rows={3}
          />
          <div className="flex flex-wrap gap-2" aria-label="Saran pertanyaan">
            {SUGGESTED_QUESTIONS.map((suggestion) => (
              <Button
                key={suggestion}
                type="button"
                variant="outline"
                size="sm"
                className="h-auto rounded-full px-3 py-1.5 text-xs"
                onClick={() => setPertanyaan(suggestion)}
              >
                {suggestion}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{pertanyaan.length}/500 karakter</span>
          <Button type="submit" variant="forest" disabled={!pertanyaan.trim() || loading}>
            {loading ? "Menjawab..." : "Tanya AI Agent"}
          </Button>
        </div>
      </form>

      {loading ? (
        <div className="mt-4">
          <ThinkingRobot />
        </div>
      ) : error ? (
        <p className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : jawaban ? (
        <section className="mt-5 rounded-2xl border border-sage/40 bg-[#fffdf7] p-5 shadow-sm">
          <div className="mb-3 border-b border-sage/30 pb-3">
            <h3 className="font-semibold text-forest">Jawaban AI Agent</h3>
          </div>
          <MarkdownText text={jawaban} className="text-foreground" />
        </section>
      ) : null}
    </section>
  );
}
