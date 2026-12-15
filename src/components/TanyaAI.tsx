import { useState, type FormEvent } from "react";
import { MessageCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownText } from "@/components/MarkdownText";

type TanyaAIProps = {
  endpoint?: string;
  mode?: "inline" | "popup";
  title?: string;
  placeholder?: string;
};

type Source = {
  id: string;
  judul: string;
};

const DEFAULT_PLACEHOLDER = "Contoh: Apa fungsi lidah buaya dan bengkoang pada skincare lokal?";
const SERVER_NOT_RUNNING_MESSAGE =
  "Server AI belum jalan. Pastikan npm run server sudah dijalankan di terminal.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSource(value: unknown): value is Source {
  return isRecord(value) && typeof value["id"] === "string" && typeof value["judul"] === "string";
}

function ThinkingRobot({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-xl border border-sage/40 bg-sage-soft text-center sm:flex-row sm:text-left ${
        compact ? "p-3" : "p-5"
      }`}
      role="status"
      aria-live="polite"
    >
      <svg
        viewBox="0 0 120 112"
        className={`${compact ? "h-16 w-16" : "h-24 w-24"} shrink-0`}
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
        Asisten AI sedang berpikir dan memeriksa catatan...
      </p>
    </div>
  );
}

export function TanyaAI({
  endpoint = "http://127.0.0.1:3001/api/tanya",
  mode = "popup",
  title = "Tanya AI",
  placeholder = DEFAULT_PLACEHOLDER,
}: TanyaAIProps) {
  const [pertanyaan, setPertanyaan] = useState("");
  const [jawaban, setJawaban] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pertanyaan.trim() || loading) return;

    setLoading(true);
    setJawaban("");
    setSources([]);
    setError("");

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pertanyaan: pertanyaan.trim() }),
      });
      const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
      if (!contentType.includes("application/json") && !contentType.includes("+json")) {
        throw new Error(SERVER_NOT_RUNNING_MESSAGE);
      }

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
        setError("Respons server tidak memuat jawaban.");
        return;
      }

      setJawaban(payload["jawaban"]);
      setSources(Array.isArray(payload["sumber"]) ? payload["sumber"].filter(isSource) : []);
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

  const questionForm = (
    <form className="space-y-3" onSubmit={submit}>
      <Textarea
        value={pertanyaan}
        onChange={(event) => setPertanyaan(event.target.value)}
        maxLength={500}
        placeholder={placeholder}
        aria-label="Pertanyaan untuk AI"
        rows={mode === "popup" ? 3 : 4}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{pertanyaan.length}/500 karakter</span>
        <Button type="submit" variant="forest" disabled={!pertanyaan.trim() || loading}>
          {loading ? "Mikir dulu..." : "Tanya"}
        </Button>
      </div>
    </form>
  );

  const answerContent = loading ? (
    <ThinkingRobot compact={mode === "popup"} />
  ) : error ? (
    <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">
      {error}
    </p>
  ) : jawaban ? (
    <div className="rounded-xl border bg-muted/40 p-4">
      <div className={mode === "popup" ? "max-h-72 overflow-y-auto pr-1" : ""}>
        <MarkdownText text={jawaban} />
      </div>
      {sources.length > 0 && (
        <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
          Sumber: {sources.map((source) => `[${source.id}] ${source.judul}`).join(", ")}
        </p>
      )}
    </div>
  ) : null;

  if (mode === "inline") {
    return (
      <section className="rounded-2xl border bg-card p-5 shadow-soft">
        <h2 className="text-lg font-semibold text-forest">{title}</h2>
        <div className="mt-4">{questionForm}</div>
        {answerContent && <div className="mt-4">{answerContent}</div>}
      </section>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <section
          className="flex max-h-[calc(100dvh-7rem)] w-[calc(100vw-2rem)] max-w-100 flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl"
          aria-label="Asisten Skincare CosmeticTrace"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 bg-forest px-4 py-3 text-white">
            <h2 className="font-semibold">Asisten Skincare CosmeticTrace</h2>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full p-1 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Tutup Tanya AI"
            >
              <X className="h-5 w-5" />
            </button>
          </header>
          <div className="space-y-4 overflow-y-auto p-4">
            {questionForm}
            {answerContent}
          </div>
        </section>
      )}
      <Button
        type="button"
        variant="forest"
        size="lg"
        className="rounded-full px-5 shadow-lg"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Tutup Tanya AI Skincare" : "Buka Tanya AI Skincare"}
      >
        {isOpen ? <X /> : <MessageCircle />}
        <span>Tanya AI Skincare</span>
      </Button>
    </div>
  );
}
