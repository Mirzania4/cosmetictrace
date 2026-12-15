const CATATAN = [
  {
    id: "CT-01",
    judul: "Lidah Buaya",
    kataKunci: ["lidah buaya", "aloe vera", "aloe barbadensis leaf extract"],
    isi: "Gel daun lidah buaya umum digunakan sebagai bahan pelembap dalam produk perawatan kulit. Tanaman ini dibudidayakan luas di Indonesia, antara lain Pontianak. Bukti klinis bervariasi; catatan ini bukan klaim khasiat atau keamanan. Referensi pada basis proyek: Surjushe A. et al. (2008), Indian J Dermatol 53(4).",
  },
  {
    id: "CT-02",
    judul: "Bengkoang",
    kataKunci: ["bengkoang", "pachyrhizus erosus", "jicama", "yam bean"],
    isi: "Ekstrak umbi bengkoang digunakan pada beberapa produk perawatan kulit sebagai bahan kosmetik. Bengkoang banyak ditanam di Jawa dan Sumatra. Bukti ilmiah terbatas dan tidak menyiratkan efek tertentu pada kulit. Referensi pada basis proyek: Lukitaningsih E. (2009), Studi bahan aktif bengkoang, Universitas Gadjah Mada.",
  },
  {
    id: "CT-03",
    judul: "Kunyit",
    kataKunci: ["kunyit", "curcuma longa", "turmeric"],
    isi: "Rimpang kunyit mengandung kurkuminoid dan digunakan sebagai bahan kosmetik serta pewarna alami. Kunyit juga digunakan dalam lulur dan jamu tradisional Jawa. Studi yang tersedia sebagian besar berskala kecil; catatan ini bukan klaim medis. Referensi pada basis proyek: Vaughn AR et al. (2016), Phytother Res 30(8).",
  },
  {
    id: "CT-04",
    judul: "Kopi",
    kataKunci: ["kopi", "coffee", "coffea arabica", "coffea robusta"],
    isi: "Ekstrak atau bubuk biji kopi digunakan pada produk pembersih dan scrub. Indonesia memiliki daerah penghasil kopi seperti Gayo, Toraja, dan Kintamani. Bukti terbatas dan tidak menunjukkan keamanan atau khasiat khusus. Referensi pada basis proyek: Rodrigues F. et al. (2015), Coffee in cosmetics, Food Research International.",
  },
  {
    id: "CT-05",
    judul: "Minyak Kelapa",
    kataKunci: ["minyak kelapa", "cocos nucifera", "coconut oil", "virgin coconut oil"],
    isi: "Minyak kelapa merupakan minyak nabati yang digunakan sebagai emolien dalam kosmetik dan tumbuh di hampir seluruh pesisir Indonesia. Hasil penelitian dapat bervariasi antar individu; catatan ini bukan klaim medis. Referensi pada basis proyek: Agero AL, Verallo-Rowell VM (2004), Dermatitis 15(3).",
  },
  {
    id: "CT-06",
    judul: "Batas Verifikasi Catatan Integritas",
    kataKunci: [
      "solana",
      "devnet",
      "blockchain",
      "memo",
      "hash",
      "signature",
      "transaksi",
      "verifikasi",
      "pencatat",
      "integritas",
      "batch",
      "bpom",
      "izin edar",
      "keaslian",
    ],
    isi: "Memo Solana CosmeticTrace memakai format CosmeticTrace|batch:<nomor-batch>|sha256:<hash>. Kecocokan hash memo terhadap hash batch menunjukkan hash yang dicatat cocok dengan nilai pembanding, bukan bukti mutlak keaslian produk fisik atau izin edar BPOM. Catatan Devnet bukan transaksi pada mainnet.",
  },
];

function normalisasi(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function cariCatatan(kata_kunci) {
  const query = normalisasi(String(kata_kunci ?? "").trim());
  if (!query) return [];

  const terms = query.split(/[^\p{L}\p{N}]+/u).filter((term) => term.length > 2);
  return CATATAN.map((catatan) => {
    const searchable = normalisasi(`${catatan.judul} ${catatan.kataKunci.join(" ")}`);
    const phraseScore = catatan.kataKunci.reduce(
      (score, keyword) => score + (query.includes(normalisasi(keyword)) ? 3 : 0),
      0,
    );
    const termScore = terms.reduce((score, term) => score + (searchable.includes(term) ? 1 : 0), 0);
    return { catatan, score: phraseScore + termScore };
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ catatan }) => ({
      id: catatan.id,
      judul: catatan.judul,
      isi: catatan.isi,
    }));
}

export function susunKonteks(catatan) {
  if (!Array.isArray(catatan) || catatan.length === 0) {
    return "Tidak ada catatan lokal yang cocok dengan kata kunci tersebut.";
  }
  return catatan.map(({ id, judul, isi }) => `[${id}] ${judul}: ${isi}`).join("\n");
}
