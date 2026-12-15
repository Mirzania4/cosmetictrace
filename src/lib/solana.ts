import { Buffer } from "buffer";
import {
  clusterApiUrl,
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SendTransactionError,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";

const globalWithBuffer = globalThis as typeof globalThis & {
  Buffer?: typeof Buffer;
};
if (typeof globalWithBuffer.Buffer === "undefined") {
  globalWithBuffer.Buffer = Buffer;
}

export interface BatchHashPayload {
  product_name: string;
  brand: string;
  batch_number: string;
  production_date: string;
  expiry_date: string;
  ingredients_snapshot: unknown;
}

export interface PhantomProvider {
  isPhantom?: boolean;
  publicKey: PublicKey | null;
  connect: () => Promise<{ publicKey: PublicKey }>;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
}

export interface PhantomWalletConnection {
  publicKey: string;
  balanceSol: number;
}

export interface SolanaDevnetRecord {
  signature: string;
  txHash: string;
  network: "Solana Devnet";
  timestamp: string;
  explorerUrl: string;
}

const DEVNET_URL = clusterApiUrl("devnet");
const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");

async function transactionErrorMessage(
  error: unknown,
  connection: Connection,
  stage: string,
): Promise<Error> {
  const errorObject =
    error !== null && typeof error === "object" ? (error as Record<string, unknown>) : null;
  const originalMessage =
    error instanceof Error
      ? error.message
      : typeof errorObject?.["message"] === "string"
        ? errorObject["message"]
        : String(error);
  const errorCode = errorObject?.["code"];
  const codeDetail =
    typeof errorCode === "string" || typeof errorCode === "number"
      ? `Kode error: ${errorCode}`
      : null;
  let serializedError: string | null = null;
  if (errorObject && !(error instanceof Error)) {
    try {
      serializedError = JSON.stringify(error) ?? String(error);
    } catch {
      serializedError = String(error);
    }
  }
  let logs: string[] = [];

  if (error instanceof SendTransactionError) {
    logs = error.transactionError.logs ?? [];
    if (logs.length === 0) {
      try {
        logs = await error.getLogs(connection);
      } catch (logError) {
        const logMessage = logError instanceof Error ? logError.message : String(logError);
        logs = [`Log transaksi tidak dapat diambil: ${logMessage}`];
      }
    }
  }

  const errorDetails = [
    originalMessage,
    codeDetail,
    serializedError ? `Detail objek: ${serializedError}` : null,
  ]
    .filter((detail): detail is string => detail !== null)
    .join("\n");
  const normalizedDetails = [errorDetails, ...logs].join("\n").toLowerCase();
  let summary: string;

  if (errorCode === -32603) {
    summary =
      "Phantom gagal menandatangani transaksi (error -32603). Jika Anda masuk ke Phantom dengan akun Google atau Apple, coba beralih ke akun Phantom berbasis Secret Recovery Phrase 12 kata, lalu pastikan jaringan wallet berada di Solana Devnet.";
  } else if (
    errorCode === 4001 ||
    normalizedDetails.includes("user rejected") ||
    normalizedDetails.includes("user denied") ||
    normalizedDetails.includes("user cancelled") ||
    normalizedDetails.includes("user canceled") ||
    normalizedDetails.includes("declined")
  ) {
    summary = "Transaksi dibatalkan atau ditolak di Phantom Wallet.";
  } else if (
    normalizedDetails.includes("insufficient") ||
    normalizedDetails.includes("attempt to debit") ||
    normalizedDetails.includes("insufficient funds")
  ) {
    summary =
      "Saldo SOL Devnet tidak cukup untuk biaya transaksi. Isi wallet dengan SOL Devnet lalu coba lagi.";
  } else if (
    normalizedDetails.includes("failed to fetch") ||
    normalizedDetails.includes("network") ||
    normalizedDetails.includes("timeout") ||
    normalizedDetails.includes("connection")
  ) {
    summary = `Koneksi Solana Devnet gagal saat ${stage}. Pastikan jaringan internet aktif dan Phantom menggunakan jaringan Devnet.`;
  } else if (stage === "meminta tanda tangan") {
    summary =
      "Phantom Wallet gagal menandatangani transaksi. Pastikan Phantom terhubung dan wallet menggunakan jaringan Devnet.";
  } else {
    summary = `Transaksi Solana Devnet gagal saat ${stage}. Pastikan wallet menggunakan jaringan Devnet dan memiliki saldo SOL Devnet.`;
  }

  return new Error(
    `${summary}\nDetail: ${errorDetails}${logs.length ? `\nLog transaksi:\n${logs.join("\n")}` : ""}`,
  );
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value !== null && typeof value === "object") {
    const objectValue = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(objectValue)
        .sort()
        .map((key) => [key, canonicalize(objectValue[key])]),
    );
  }

  return value;
}

export async function computeBatchSha256(payload: BatchHashPayload): Promise<string> {
  const canonicalPayload = canonicalize({
    product_name: payload.product_name,
    brand: payload.brand,
    batch_number: payload.batch_number,
    production_date: payload.production_date,
    expiry_date: payload.expiry_date,
    ingredients_snapshot: payload.ingredients_snapshot,
  });
  const encodedPayload = new TextEncoder().encode(JSON.stringify(canonicalPayload));
  const digest = await crypto.subtle.digest("SHA-256", encodedPayload);

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

type PhantomWalletWindow = Window & {
  phantom?: { solana?: PhantomProvider };
  solana?: PhantomProvider;
};

export function getPhantomProvider(): PhantomProvider | null {
  if (typeof window === "undefined") {
    return null;
  }

  const walletWindow = window as PhantomWalletWindow;
  return walletWindow.phantom?.solana ?? walletWindow.solana ?? null;
}

export async function connectPhantomWallet(): Promise<PhantomWalletConnection> {
  const provider = getPhantomProvider();
  if (!provider) {
    throw new Error("Phantom Wallet tidak ditemukan di browser ini.");
  }

  const { publicKey: rawKey } = await provider.connect();
  const publicKey = new PublicKey(rawKey.toBase58());
  const connection = new Connection(DEVNET_URL, "confirmed");
  const balanceLamports = await connection.getBalance(publicKey, "confirmed");

  return {
    publicKey: publicKey.toBase58(),
    balanceSol: balanceLamports / LAMPORTS_PER_SOL,
  };
}

export async function recordHashToSolanaDevnet(
  batchNumber: string,
  sha256Hash: string,
): Promise<SolanaDevnetRecord> {
  if (!batchNumber.trim()) {
    throw new Error("Nomor batch wajib diisi.");
  }

  if (!/^[\da-f]{64}$/i.test(sha256Hash)) {
    throw new Error("Hash SHA-256 harus terdiri dari 64 karakter hexadecimal.");
  }

  const provider = getPhantomProvider();
  if (!provider) {
    throw new Error("Phantom Wallet tidak ditemukan di browser ini.");
  }

  const connection = new Connection(DEVNET_URL, "confirmed");
  let stage = "menghubungkan Phantom Wallet";

  try {
    const rawKey = provider.publicKey ?? (await provider.connect()).publicKey;
    const publicKey = new PublicKey(rawKey.toBase58());
    stage = "memeriksa saldo Devnet";
    const balanceLamports = await connection.getBalance(publicKey, "confirmed");
    if (balanceLamports === 0) {
      throw new Error(
        "Saldo SOL Devnet wallet adalah 0 SOL. Dapatkan SOL Devnet dari faucet sebelum mencatat transaksi.",
      );
    }

    stage = "mengambil blockhash Devnet";
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
    const memo = `CosmeticTrace|batch:${batchNumber}|sha256:${sha256Hash}`;
    const memoBytes = new TextEncoder().encode(memo);
    const memoInstruction = new TransactionInstruction({
      keys: [{ pubkey: publicKey, isSigner: true, isWritable: false }],
      programId: MEMO_PROGRAM_ID,
      data: Buffer.from(memoBytes),
    });
    const transaction = new Transaction();
    transaction.feePayer = publicKey;
    transaction.recentBlockhash = blockhash;
    transaction.add(memoInstruction);

    stage = "meminta tanda tangan";
    const signedTx = await provider.signTransaction(transaction);
    stage = "mengirim transaksi ke Devnet";
    const signature = await connection.sendRawTransaction(signedTx.serialize(), {
      skipPreflight: false,
      preflightCommitment: "confirmed",
    });

    stage = "menunggu konfirmasi Devnet";
    const confirmation = await connection.confirmTransaction(
      { signature, blockhash, lastValidBlockHeight },
      "confirmed",
    );

    if (confirmation.value.err) {
      throw new Error(
        `Node Solana Devnet menolak transaksi: ${JSON.stringify(confirmation.value.err)}`,
      );
    }

    return {
      signature,
      txHash: signature,
      network: "Solana Devnet",
      timestamp: new Date().toISOString(),
      explorerUrl: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
    };
  } catch (error) {
    console.error("Detail error Solana/Phantom:", error);
    throw await transactionErrorMessage(error, connection, stage);
  }
}
