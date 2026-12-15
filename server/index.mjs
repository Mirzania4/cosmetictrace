import express from "express";
import Groq from "groq-sdk";
import { jalankanAgent } from "./agent.mjs";

const app = express();
const host = "127.0.0.1";
const port = 3001;
const allowedOrigins = new Set(["http://localhost:8080", "http://127.0.0.1:8080"]);
const PESAN_PENOLAKAN =
  "Maaf, pertanyaan tersebut tidak masuk ke dalam topik CosmeticTrace. Saya hanya dapat membantu pertanyaan seputar perawatan kulit, kategori skincare (Facial Wash, Toner, Serum, Moisturizer, Sunscreen, Essence), bahan kosmetik, serta fitur Admin dan Produsen.";

app.use((req, res, next) => {
  const origin = req.get("Origin");
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: "20kb" }));

function kirimError(res, err) {
  console.error("Kesalahan pada server AI:", err);

  if (err instanceof Groq.RateLimitError) {
    return res
      .status(429)
      .json({ error: "Kena batas pemakaian Groq. Tunggu sebentar lalu coba lagi." });
  }
  if (err instanceof Groq.AuthenticationError || !process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: "API key Groq salah atau belum diisi di server/.env." });
  }
  if (err instanceof Groq.APIConnectionError) {
    return res
      .status(502)
      .json({ error: "Server tidak bisa menghubungi Groq. Periksa koneksi internet." });
  }
  if (err instanceof Groq.APIError) {
    return res.status(502).json({ error: `Groq menolak permintaan: ${err.message}` });
  }

  return res.status(500).json({ error: "Server AI error. Periksa terminal server." });
}

app.post("/api/tanya", async (req, res) => {
  const { pertanyaan } = req.body ?? {};
  if (typeof pertanyaan !== "string" || !pertanyaan.trim() || pertanyaan.length > 500) {
    return res.status(400).json({ error: "Pertanyaan wajib diisi, maksimal 500 karakter." });
  }

  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      temperature: 0.3,
      max_completion_tokens: 1024,
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content: `Kamu adalah asisten CosmeticTrace. Pahami typo, ejaan tidak baku, istilah sehari-hari, dan variasi penyebutan berdasarkan konteks; jangan menolak atau meminta pengguna mengulang hanya karena salah ketik, misalnya "jerwat", "sunscren", atau "moisurizer".

Jawab dengan ramah, jelas, dan mudah dipahami tentang:
- Kategori skincare Facial Wash, Toner, Serum, Moisturizer, Sunscreen, dan Essence, serta perawatan kulit wajah maupun tubuh dan kondisi umum seperti jerawat/punggung berjerawat, bruntusan, flek, kulit kering, berminyak, kusam, atau sensitif.
- Fungsi umum bahan aktif dan bahan lokal kosmetik, komposisi, serta cara pemakaian dasar produk. Berikan informasi umum, bukan diagnosis medis atau pengganti saran dokter; hindari klaim penyembuhan atau keamanan mutlak.
- Fitur dan alur kerja yang tersedia untuk Admin dan Produsen CosmeticTrace, termasuk produk, batch, QR Code, Explorer, dan basis pengetahuan.

Susun jawaban ringkas dan terstruktur agar mudah dibaca di popup kecil; gunakan poin-poin atau tabel kecil maksimal 3 kolom bila membantu, dan hindari tabel panjang.

Tolak hanya pertanyaan yang benar-benar tidak berkaitan dengan perawatan kulit, kosmetik, atau fitur CosmeticTrace, seperti politik, sejarah umum, matematika, coding, atau sepak bola. Untuk pertanyaan di luar konteks itu, balas hanya dengan kalimat berikut tanpa tambahan apa pun: ${PESAN_PENOLAKAN} Jangan memberi diagnosis medis, klaim atau kepastian izin BPOM, atau vonis bahwa produk fisik pasti asli/palsu. Untuk gejala berat atau menetap, sarankan berkonsultasi dengan tenaga kesehatan. Jawab dalam bahasa Indonesia.`,
        },
        { role: "user", content: pertanyaan.trim() },
      ],
    });

    const jawaban = completion.choices[0]?.message?.content;
    if (typeof jawaban !== "string" || !jawaban.trim()) {
      throw new Error("Respons Groq tidak berisi jawaban.");
    }

    return res.json({ jawaban: jawaban.trim() });
  } catch (err) {
    return kirimError(res, err);
  }
});

app.post("/api/agent", async (req, res) => {
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
  const { pertanyaan, txSignature, sha256Hash, batchNumber, batchIngredients } = body;

  if (typeof pertanyaan !== "string" || pertanyaan.length > 500) {
    return res.status(400).json({ error: "Pertanyaan wajib diisi, maksimal 500 karakter." });
  }
  const pertanyaanTrim = pertanyaan.trim();
  if (!pertanyaanTrim) {
    return res.status(400).json({ error: "Pertanyaan wajib diisi, maksimal 500 karakter." });
  }

  if (
    (txSignature !== undefined && typeof txSignature !== "string") ||
    (sha256Hash !== undefined && typeof sha256Hash !== "string") ||
    (batchNumber !== undefined && typeof batchNumber !== "string") ||
    (batchIngredients !== undefined && typeof batchIngredients !== "string")
  ) {
    return res
      .status(400)
      .json({ error: "Signature, hash, nomor batch, dan komposisi harus berupa teks." });
  }

  const normalizedSignature = txSignature?.trim() ?? "";
  const suppliedHash = sha256Hash?.trim() ?? "";
  const hashCandidate = suppliedHash.replace(/^0x/i, "");
  const hashIsLegacy = Boolean(suppliedHash) && !/^[\da-f]{64}$/i.test(hashCandidate);
  const normalizedHash = hashIsLegacy ? "" : hashCandidate;
  const normalizedBatchNumber = batchNumber?.trim() ?? "";
  const normalizedBatchIngredients = batchIngredients?.trim() ?? "";
  if (normalizedSignature.length > 128) {
    return res.status(400).json({ error: "Signature transaksi Solana terlalu panjang." });
  }
  if (normalizedBatchNumber.length > 120 || /[|\u0000-\u001f]/.test(normalizedBatchNumber)) {
    return res.status(400).json({ error: "Nomor batch tidak valid." });
  }
  if (normalizedBatchIngredients.length > 5000) {
    return res.status(400).json({ error: "Komposisi batch terlalu panjang." });
  }

  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const result = await jalankanAgent(groq, "openai/gpt-oss-20b", pertanyaanTrim, {
      txSignature: normalizedSignature,
      sha256Hash: normalizedHash,
      batchNumber: normalizedBatchNumber,
      batchIngredients: normalizedBatchIngredients,
      hashContextNote: hashIsLegacy
        ? "Nilai hash tersimpan di data awal/lokal, bukan SHA-256 64 karakter hexadecimal, sehingga tidak digunakan sebagai hash pembanding."
        : "",
    });
    return res.json(result);
  } catch (err) {
    return kirimError(res, err);
  }
});

const server = app.listen(port, host);
server.on("listening", () => {
  console.log("Server AI CosmeticTrace jalan di http://127.0.0.1:3001");
});
server.on("error", (err) => {
  console.error(`Server gagal jalan: ${err.message}`);
  process.exit(1);
});
