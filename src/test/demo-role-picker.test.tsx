import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoRolePicker } from "@/components/DemoRolePicker";

let originalMediaDevices: PropertyDescriptor | undefined;

function renderPicker() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <DemoRolePicker />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  if (originalMediaDevices) {
    Object.defineProperty(navigator, "mediaDevices", originalMediaDevices);
  } else {
    Reflect.deleteProperty(navigator, "mediaDevices");
  }
  originalMediaDevices = undefined;
});

describe("DemoRolePicker QR scanner", () => {
  it("replaces the pasted link and separate image upload with camera and gallery controls", () => {
    renderPicker();

    expect(screen.getByLabelText("Cari nama produk atau nomor batch")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pindai via Kamera" })).toBeInTheDocument();
    expect(screen.getByLabelText("Pilih dari Galeri")).toHaveAttribute("accept", "image/*");
    expect(screen.queryByText("Tempel tautan QR atau ID batch")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Buka verifikasi" })).not.toBeInTheDocument();
    expect(screen.queryByText("Atau unggah gambar QR")).not.toBeInTheDocument();
  });

  it("shows a friendly message when camera permission is denied", async () => {
    originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(
        Object.assign(new Error("Permission denied"), { name: "NotAllowedError" }),
      );
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });

    renderPicker();
    fireEvent.click(screen.getByRole("button", { name: "Pindai via Kamera" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Izin kamera tidak diberikan. Izinkan akses kamera di browser",
      );
    });
    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: "environment" },
      audio: false,
    });
  });

  it("stops camera tracks when the scanner is closed", async () => {
    originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
    const track = { stop: vi.fn() };
    const stream = { getTracks: () => [track] } as unknown as MediaStream;
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () =>
        ({
          drawImage: vi.fn(),
          getImageData: vi.fn(() => ({
            data: new Uint8ClampedArray(4),
            width: 1,
            height: 1,
          })),
        }) as unknown as CanvasRenderingContext2D,
    );
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(() => 1),
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    renderPicker();
    fireEvent.click(screen.getByRole("button", { name: "Pindai via Kamera" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Pratinjau pemindai QR kamera")).toBeInTheDocument(),
    );
    await waitFor(() => expect(getUserMedia).toHaveBeenCalled());

    fireEvent.click(screen.getByRole("button", { name: "Tutup Kamera" }));
    await waitFor(() => expect(track.stop).toHaveBeenCalled());
  });
});
