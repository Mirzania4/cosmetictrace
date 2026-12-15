import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowRight,
  Camera,
  CameraOff,
  ImagePlus,
  QrCode,
  Search,
  ShieldCheck,
  Store,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { setDemoRole, type DemoRole } from "@/lib/demo-mode";
import { searchDemoBatches } from "@/lib/demo-data";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import jsQR from "jsqr";

const BATCH_ID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    const releaseUrl = () => URL.revokeObjectURL(objectUrl);
    image.onload = () => {
      releaseUrl();
      resolve(image);
    };
    image.onerror = () => {
      releaseUrl();
      reject(new Error("Gambar QR tidak dapat dibuka."));
    };
    image.src = objectUrl;
  });
}

function extractBatchId(value: string): string | null {
  const trimmed = value.trim();
  if (BATCH_ID_PATTERN.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed, window.location.origin);
    const match = url.pathname.match(/\/verify\/([^/]+)\/?$/i);
    const batchId = match?.[1];
    return batchId && BATCH_ID_PATTERN.test(batchId) ? batchId : null;
  } catch {
    return null;
  }
}

function decodeQr(imageData: ImageData): string | null {
  return (
    jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "attemptBoth",
    })?.data ?? null
  );
}

function cameraErrorMessage(error: unknown): string {
  if (error instanceof Error && error.name === "NotAllowedError") {
    return "Izin kamera tidak diberikan. Izinkan akses kamera di browser atau pilih gambar QR dari galeri.";
  }
  if (error instanceof Error && ["NotFoundError", "DevicesNotFoundError"].includes(error.name)) {
    return "Kamera tidak ditemukan di perangkat ini. Anda dapat memilih gambar QR dari galeri.";
  }
  if (error instanceof Error && ["NotReadableError", "TrackStartError"].includes(error.name)) {
    return "Kamera tidak dapat digunakan saat ini. Tutup aplikasi lain yang memakai kamera atau pilih gambar QR.";
  }
  return "Kamera tidak dapat dibuka. Pastikan browser memiliki izin kamera, atau pilih gambar QR dari galeri.";
}

export function DemoRolePicker() {
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [qrError, setQrError] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const searchTerm = search.trim();
  const { data: results = [], error: searchError } = useQuery({
    queryKey: ["demo-public-search", searchTerm],
    enabled: searchTerm.length >= 2,
    queryFn: () => searchDemoBatches(searchTerm),
  });

  const enter = (role: DemoRole) => {
    setBusy(true);
    try {
      setDemoRole(role);
      window.location.assign("/dashboard");
    } catch (error) {
      setBusy(false);
      toast.error(error instanceof Error ? error.message : "Gagal memilih peran.");
    }
  };

  const openBatch = useCallback((batchId: string) => {
    window.location.assign(`/verify/${batchId}`);
  }, []);

  const handleDecodedQr = useCallback(
    (value: string): boolean => {
      const batchId = extractBatchId(value);
      if (!batchId) {
        setQrError("Isi QR Code bukan ID batch atau tautan verifikasi CosmeticTrace yang valid.");
        return false;
      }
      setQrError("");
      setCameraOpen(false);
      openBatch(batchId);
      return true;
    },
    [openBatch],
  );

  const handleQrImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setQrError("Pilih file gambar yang berisi QR Code.");
      return;
    }

    try {
      const image = await loadImage(file);
      if (!image.naturalWidth || !image.naturalHeight) {
        throw new Error("Ukuran gambar QR tidak valid.");
      }

      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) {
        throw new Error("Browser tidak dapat memproses gambar QR.");
      }

      context.drawImage(image, 0, 0);
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const decodedValue = decodeQr(imageData);
      if (!decodedValue) {
        setQrError("QR Code tidak ditemukan pada gambar. Pilih gambar QR yang lebih jelas.");
        return;
      }
      handleDecodedQr(decodedValue);
    } catch (error) {
      setQrError(error instanceof Error ? error.message : "Gagal membaca gambar QR.");
    }
  };

  useEffect(() => {
    if (!cameraOpen) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let animationFrame: number | null = null;

    const stopStream = () => {
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      stream?.getTracks().forEach((track) => track.stop());
      if (videoRef.current?.srcObject === stream) videoRef.current.srcObject = null;
    };

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Kamera tidak tersedia di browser ini.");
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) {
          throw new Error("Pratinjau kamera tidak dapat dibuka.");
        }
        video.srcObject = stream;
        await video.play();

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Browser tidak dapat memproses gambar kamera.");

        const scanFrame = () => {
          if (cancelled) return;
          try {
            if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0) {
              const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
              canvas.width = Math.round(video.videoWidth * scale);
              canvas.height = Math.round(video.videoHeight * scale);
              context.drawImage(video, 0, 0, canvas.width, canvas.height);
              const value = decodeQr(context.getImageData(0, 0, canvas.width, canvas.height));
              if (value && handleDecodedQr(value)) {
                stopStream();
                return;
              }
            }
          } catch {
            stopStream();
            setQrError(
              "Terjadi kendala saat membaca QR dari kamera. Coba pindai lagi atau pilih gambar.",
            );
            setCameraOpen(false);
            return;
          }
          animationFrame = requestAnimationFrame(scanFrame);
        };
        animationFrame = requestAnimationFrame(scanFrame);
      } catch (error) {
        stopStream();
        if (!cancelled) {
          setQrError(cameraErrorMessage(error));
          setCameraOpen(false);
        }
      }
    };

    void startCamera();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [cameraOpen, handleDecodedQr]);

  return (
    <main className="min-h-screen bg-hero px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between">
          <Logo />
        </header>
        <section className="mx-auto mt-16 max-w-2xl text-center">
          <h1 className="text-4xl font-semibold text-forest sm:text-5xl">Pilih Akses Pengguna</h1>
          <p className="mt-4 text-muted-foreground">
            Pilih peran untuk melanjutkan dan melihat fitur sesuai tanggung jawab pengguna.
          </p>
        </section>
        <section className="mx-auto mt-10 max-w-3xl rounded-3xl border bg-card p-7 shadow-soft">
          <div className="flex items-center gap-3">
            <QrCode className="h-7 w-7 text-forest" />
            <div>
              <h2 className="text-2xl font-semibold text-forest">
                Verifikasi Publik Produk (Konsumen)
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Cari produk atau batch yang telah disetujui, atau pindai QR Code.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <label htmlFor="public-batch-search" className="mb-2 block text-sm font-medium">
              Cari nama produk atau nomor batch
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="public-batch-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Contoh: NS-2026-001 atau Aloe Vera"
                className="pl-9"
              />
            </div>
            {search.trim().length >= 2 && (
              <div className="mt-3 space-y-2">
                {searchError && (
                  <p
                    role="alert"
                    className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
                  >
                    {searchError instanceof Error ? searchError.message : "Pencarian batch gagal."}
                  </p>
                )}
                {!searchError && results.length === 0 && (
                  <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                    Batch yang cocok dan telah disetujui tidak ditemukan.
                  </p>
                )}
                {results.map((result) => (
                  <a
                    key={result.batch_id}
                    href={`/verify/${result.batch_id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors hover:border-primary hover:bg-sage-soft"
                  >
                    <span>
                      <span className="block font-medium">{result.product_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {result.brand} · Batch{" "}
                        <span className="font-mono">{result.batch_number}</span>
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-forest" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 space-y-4 border-t pt-5">
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant={cameraOpen ? "outline" : "forest"}
                onClick={() => {
                  setQrError("");
                  setCameraOpen((open) => !open);
                }}
              >
                {cameraOpen ? <CameraOff /> : <Camera />}
                {cameraOpen ? "Tutup Kamera" : "Pindai via Kamera"}
              </Button>
              <Button asChild variant="outline">
                <label htmlFor="public-qr-image" className="cursor-pointer">
                  <ImagePlus /> Pilih dari Galeri
                </label>
              </Button>
              <input
                id="public-qr-image"
                className="sr-only"
                type="file"
                accept="image/*"
                onChange={handleQrImage}
              />
            </div>
            {cameraOpen && (
              <div className="overflow-hidden rounded-2xl border border-sage/40 bg-black">
                <video
                  ref={videoRef}
                  className="aspect-video w-full object-cover"
                  autoPlay
                  muted
                  playsInline
                  aria-label="Pratinjau pemindai QR kamera"
                />
              </div>
            )}
          </div>
          {qrError && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
            >
              {qrError}
            </p>
          )}
        </section>

        <div className="mx-auto mt-6 grid max-w-3xl gap-5 md:grid-cols-2">
          <section className="rounded-3xl border bg-card p-7 shadow-soft">
            <ShieldCheck className="h-8 w-8 text-forest" />
            <h2 className="mt-4 text-2xl font-semibold">Masuk sebagai Admin</h2>
            <p className="mt-2 min-h-12 text-sm text-muted-foreground">
              Tinjau pengajuan batch, catat hash integritas, dan kelola basis pengetahuan lokal.
            </p>
            <Button
              className="mt-6 w-full"
              variant="forest"
              disabled={busy}
              onClick={() => enter("admin")}
            >
              Buka Dashboard Admin <ArrowRight />
            </Button>
          </section>
          <section className="rounded-3xl border bg-card p-7 shadow-soft">
            <Store className="h-8 w-8 text-forest" />
            <h2 className="mt-4 text-2xl font-semibold">Masuk sebagai Produsen</h2>
            <p className="mt-2 min-h-12 text-sm text-muted-foreground">
              Kelola data produk dan batch produksi, lalu ajukan batch ke Admin.
            </p>
            <Button
              className="mt-6 w-full"
              variant="forest"
              disabled={busy}
              onClick={() => enter("produsen")}
            >
              Buka Dashboard Produsen <ArrowRight />
            </Button>
          </section>
        </div>
      </div>
    </main>
  );
}
