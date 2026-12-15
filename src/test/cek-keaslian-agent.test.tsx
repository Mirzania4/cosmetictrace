import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CekKeaslianAgent } from "@/components/CekKeaslianAgent";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CekKeaslianAgent", () => {
  it("starts with an empty question", () => {
    render(<CekKeaslianAgent />);

    expect(screen.getByRole("textbox", { name: "Pertanyaan" })).toHaveValue("");
  });

  it("shows a styled Markdown answer without tool trace cards", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        jawaban: "Catatan batch ditemukan.",
        jejak: [
          {
            tool: "cek_bukti_onchain",
            input: { tx_signature: "signature" },
            output: {
              tercatat: true,
              pencatat: "wallet-address",
              pencatat_resmi: true,
              nama_pencatat: "Admin CosmeticTrace",
            },
          },
          {
            tool: "cari_pengetahuan_lokal",
            input: { kata_kunci: "batch" },
            output: {
              catatan: "[CT-01] Verifikasi: Catatan pertama.\n[CT-02] BPOM: Catatan izin.",
            },
          },
          {
            tool: "cek_bukti_onchain",
            input: { tx_signature: "signature" },
            output: {
              tercatat: true,
              pencatat: "wallet-address",
              pencatat_resmi: true,
              nama_pencatat: "Admin CosmeticTrace",
              waktu_wib: "12 Desember 2026",
            },
          },
          {
            tool: "cari_pengetahuan_lokal",
            input: { kata_kunci: "hash" },
            output: {
              catatan: "[CT-01] Verifikasi: Catatan duplikat.\n[CT-03] Hash: Catatan hash.",
            },
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <CekKeaslianAgent
        defaultBatchNumber="BATCH-123"
        defaultSha256Hash="abc123"
        defaultTxSignature="tx-signature-123"
        defaultBatchIngredients="Aloe Barbadensis Leaf Extract"
      />,
    );
    expect(screen.queryByText("Hash SHA-256")).not.toBeInTheDocument();
    expect(screen.queryByText("Signature transaksi")).not.toBeInTheDocument();
    expect(screen.queryByText("BATCH-123")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Apa batas verifikasi & izin BPOM-nya?" }));
    fireEvent.click(screen.getByRole("button", { name: "Tanya AI Agent" }));

    await waitFor(() => expect(screen.getByText("Catatan batch ditemukan.")).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Jawaban AI Agent" })).toBeInTheDocument();
    expect(screen.queryByText("Jejak Pemeriksaan Tool (Transparan)")).not.toBeInTheDocument();
    expect(screen.queryByText("Pemeriksaan Solana Devnet")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:3001/api/agent",
      expect.objectContaining({
        body: expect.stringContaining(
          '"batchNumber":"BATCH-123","batchIngredients":"Aloe Barbadensis Leaf Extract"',
        ),
      }),
    );
    expect(fetchMock.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({
        body: expect.stringContaining('"sha256Hash":"abc123","batchNumber":"BATCH-123"'),
      }),
    );
    expect(fetchMock.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({
        body: expect.stringContaining('"txSignature":"tx-signature-123"'),
      }),
    );
  });
});
