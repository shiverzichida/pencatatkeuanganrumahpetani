import { preprocessImageForOcr } from "./imageUtils";
import { suggestCategoryForItem } from "./quickParser";
import { getTodayDateInput } from "./utils";
import {
  WhatsAppDraftTransaction,
  WhatsAppParseResult,
  parseIndoPriceToken,
  parseWhatsAppConversation,
} from "./whatsappParser";

const RECEIPT_UNIT_REGEX =
  "pcs|btg|batang|sak|zak|pick\\s*up|pickup|rit|m3|kubik|m2|kg|kilo|lembar|lbr|buah|bj|biji|roll|rol|dus|kotak|box|kaleng|klg|liter|ltr|truk|hari|hr|pekerja|orang|org|paket|pkt|ls|set|unit|pasang|psg|ikat|kodi|meter|mtr|m";

const RECEIPT_PRICE_STR =
  "(?:rp\\.?\\s*)?(?:\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d+)?\\s*(?:jt|juta|rb|ribu|k)\\b|\\d{4,9}\\b)(?:,-)?";

const RECEIPT_NOISE_REGEX =
  /^(?:sub\s*total|subtotal|grand\s*total|total(?:\s+(?:belanja|bayar|harga|item|qty|nota|tagihan|semua|pembayaran))?|jumlah(?:\s+(?:bayar|harga|item|nota|tagihan|semua))?|tunai|cash|bayar|dibayar|debit|kredit|qris|transfer|kembali|kembalian|uang\s*kembali|ppn|pajak|tax|diskon|disc|potongan|terima\s*kasih|kasir\b|operator\b|admin\b|no\.?\s*(?:nota|faktur|struk|bon|inv|invoice|telp|hp)|telp\b|hp\b|wa\b|jl\.?\b|jalan\b|npwp\b|kepada\b|yth\.?|hormat\s*kami|tanda\s*terima|nota\s*kontan|faktur\s*penjualan|struk\s*belanja)/i;

const UNIT_MAP: Record<string, string> = {
  batang: "btg",
  zak: "sak",
  kilo: "kg",
  lbr: "lembar",
  rol: "roll",
  klg: "kaleng",
  ltr: "liter",
  pickup: "pick up",
  buah: "pcs",
  bj: "pcs",
  biji: "pcs",
  hr: "hari",
  orang: "pekerja",
  org: "pekerja",
  pkt: "paket",
  psg: "pasang",
  mtr: "meter",
};

function normalizeReceiptOcrLine(line: string): string {
  // Perbaiki artefak umum hasil OCR pada angka harga (mis. 82.OOO -> 82.000, Rp, -> Rp )
  let s = line
    .replace(/\u00a0/g, " ")
    .replace(/[|¦]/g, " ")
    .replace(/\bRp[,:;]?\s*/gi, "Rp ")
    .replace(/\s+/g, " ")
    .trim();

  s = s.replace(/(\d)[.,]([Oo]{3})\b/g, "$1.000");
  s = s.replace(/(\d)([Oo]{2,})\b/g, (_, d: string, zeros: string) => {
    return `${d}${"0".repeat(zeros.length)}`;
  });
  return s;
}

export function parseReceiptPriceToken(raw: string): number {
  const trimmed = (raw || "").trim();
  if (!trimmed) return 0;
  // Tangani pemisah ribuan koma ala struk POS: "82,000" atau "1,080,000"
  const commaThousand = trimmed.replace(/^rp\.?\s*/i, "").replace(/,-$/, "").trim();
  if (/^\d{1,3}(?:,\d{3})+$/.test(commaThousand)) {
    const val = parseInt(commaThousand.replace(/,/g, ""), 10);
    return val >= 100 ? val : 0;
  }
  return parseIndoPriceToken(trimmed);
}

function containsReceiptPrice(line: string): boolean {
  const regex = new RegExp(RECEIPT_PRICE_STR, "gi");
  const matches = line.match(regex);
  if (!matches) return false;
  return matches.some((m) => parseReceiptPriceToken(m) > 0);
}

function extractStoreFromHeaderLines(lines: string[]): string {
  const maxCheck = Math.min(lines.length, 6);
  for (let i = 0; i < maxCheck; i++) {
    const line = lines[i].trim();
    if (!line || RECEIPT_NOISE_REGEX.test(line) || containsReceiptPrice(line)) {
      continue;
    }
    const explicitMatch = line.match(
      /((?:TB|Toko(?:\s+Bangunan)?|UD|CV|PT|Depot|Mitra\s*10|Depo)\s+[A-Za-z0-9\s.'-]{2,40})/i
    );
    if (explicitMatch) {
      return explicitMatch[1].trim();
    }
  }

  // Fallback: baris paling atas yang pendek dan dominan huruf (nama toko di kop struk)
  for (let i = 0; i < Math.min(lines.length, 3); i++) {
    const line = lines[i].trim();
    if (
      line.length >= 4 &&
      line.length <= 42 &&
      !RECEIPT_NOISE_REGEX.test(line) &&
      !containsReceiptPrice(line) &&
      !/\d{2}[\/-]\d{2}[\/-]\d{2,4}/.test(line) &&
      /[A-Za-z]{3,}/.test(line)
    ) {
      return line;
    }
  }

  return "";
}

function extractReceiptDate(lines: string[], fallbackDate: string): string {
  const monthMap: Record<string, number> = {
    jan: 1,
    januari: 1,
    feb: 2,
    februari: 2,
    mar: 3,
    maret: 3,
    apr: 4,
    april: 4,
    mei: 5,
    may: 5,
    jun: 6,
    juni: 6,
    jul: 7,
    juli: 7,
    agu: 8,
    agustus: 8,
    aug: 8,
    sep: 9,
    september: 9,
    okt: 10,
    oktober: 10,
    oct: 10,
    nov: 11,
    november: 11,
    des: 12,
    desember: 12,
    dec: 12,
  };

  for (const line of lines) {
    const numMatch = line.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})\b/);
    if (numMatch) {
      const d = Number(numMatch[1]);
      const m = Number(numMatch[2]);
      const rawY = Number(numMatch[3]);
      const y = rawY < 100 ? 2000 + rawY : rawY;
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2099) {
        return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      }
    }

    const txtMatch = line.match(
      /\b(\d{1,2})\s+(jan(?:uari)?|feb(?:ruari)?|mar(?:et)?|apr(?:il)?|mei|may|jun(?:i)?|jul(?:i)?|agu(?:stus)?|aug|sep(?:tember)?|okt(?:ober)?|oct|nov(?:ember)?|des(?:ember)?|dec)\s+(\d{2,4})\b/i
    );
    if (txtMatch) {
      const d = Number(txtMatch[1]);
      const m = monthMap[txtMatch[2].toLowerCase()];
      const rawY = Number(txtMatch[3]);
      const y = rawY < 100 ? 2000 + rawY : rawY;
      if (m && d >= 1 && d <= 31 && y >= 2000 && y <= 2099) {
        return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      }
    }
  }

  return fallbackDate;
}

function normalizeReceiptUnit(rawUnit?: string, itemName = ""): string {
  if (!rawUnit || !rawUnit.trim()) {
    if (/cerucuk|besi|kayu|pipa/i.test(itemName)) return "btg";
    if (/semen|mortar/i.test(itemName)) return "sak";
    if (/pasir|batu|tanah/i.test(itemName)) return "pick up";
    return "pcs";
  }
  const key = rawUnit.toLowerCase().replace(/\s+/g, "");
  return UNIT_MAP[key] || rawUnit.toLowerCase().trim();
}

function cleanReceiptItemName(raw: string): string {
  const cleaned = raw
    .replace(/^\s*(?:[-*•]+|\d{1,2}[.)])\s*/, "")
    .replace(/^[,.:;\-–\s]+|[,.:;\-–\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Menggabungkan item struk kasir 2 baris (Baris 1: nama barang, Baris 2: "10 x 82.000 820.000").
 */
function mergeMultiLinePosItems(lines: string[]): string[] {
  const merged: string[] = [];
  const qtyPriceStartRegex = new RegExp(
    `^\\d+(?:[.,]\\d+)?\\s*(?:${RECEIPT_UNIT_REGEX})?\\s*(?:x|×|\\*|@)`,
    "i"
  );

  for (let i = 0; i < lines.length; i++) {
    const curr = lines[i];
    const next = lines[i + 1];
    if (
      next &&
      !RECEIPT_NOISE_REGEX.test(curr) &&
      !containsReceiptPrice(curr) &&
      qtyPriceStartRegex.test(next) &&
      containsReceiptPrice(next)
    ) {
      merged.push(`${curr} ${next}`);
      i += 1;
    } else {
      merged.push(curr);
    }
  }
  return merged;
}

function tryParseTwoPriceReceiptLine(
  line: string,
  context: {
    date: string;
    vendor: string;
    paymentStatus: "Lunas" | "Bon / Tempo";
    categories: string[];
  },
  index: number
): WhatsAppDraftTransaction | null {
  const twoPriceRegex = new RegExp(
    `^(.*)\\s+(\\d+(?:[.,]\\d+)?)(?![.,]?\\d)(?:\\s*(${RECEIPT_UNIT_REGEX})\\b)?(?:\\s*(?:@|x|×|\\*|per)\\s*|\\s+)(${RECEIPT_PRICE_STR})\\s+(?:=|total)?\\s*(${RECEIPT_PRICE_STR})$`,
    "i"
  );
  const match = line.match(twoPriceRegex);
  if (!match) return null;

  const itemName = cleanReceiptItemName(match[1]);
  const qty = parseFloat(match[2].replace(",", "."));
  const unitPrice = parseReceiptPriceToken(match[4]);
  const totalPrice = parseReceiptPriceToken(match[5]);

  if (!itemName || Number.isNaN(qty) || qty <= 0 || unitPrice <= 0 || totalPrice <= 0) {
    return null;
  }

  const expected = qty * unitPrice;
  const tolerance = Math.max(200, expected * 0.03);
  if (Math.abs(expected - totalPrice) > tolerance) {
    return null;
  }

  const unit = normalizeReceiptUnit(match[3], itemName);
  const suggestedCategory = suggestCategoryForItem(itemName, context.categories);

  return {
    tempId: `rcpt-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    selected: true,
    date: context.date,
    category: "",
    suggestedCategory,
    itemName,
    qty,
    unit,
    unitPrice,
    totalPrice,
    priceMode: "unit",
    parsedAmount: unitPrice,
    vendor: context.vendor,
    paymentStatus: context.paymentStatus,
    notes: context.vendor ? `Dari foto nota • ${context.vendor}` : "Dari foto nota",
    sourceLine: line,
  };
}

/**
 * Mengubah teks hasil OCR / pembacaan nota menjadi daftar draft transaksi.
 */
export function parseReceiptText(
  rawText: string,
  options: { fallbackDate?: string; categories?: string[] } = {}
): WhatsAppParseResult {
  const fallbackDate = options.fallbackDate || getTodayDateInput();
  const categories = options.categories || [];
  const rawLines = (rawText || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map(normalizeReceiptOcrLine)
    .filter(Boolean);

  if (rawLines.length === 0) {
    return { items: [], ignoredLines: 0, messageCount: 0 };
  }

  const detectedVendor = extractStoreFromHeaderLines(rawLines);
  const detectedDate = extractReceiptDate(rawLines, fallbackDate);
  const joinedLower = rawLines.join(" ").toLowerCase();
  const hasBonCue =
    /\b(bon\s*dulu|tempo|belum\s*(?:di)?bayar|belum\s*lunas|hutang|utang|kasbon|piutang)\b/i.test(
      joinedLower
    ) && !/\b(lunas|tunai|cash|dibayar\s+lunas)\b/i.test(joinedLower);
  const defaultStatus: "Lunas" | "Bon / Tempo" = hasBonCue ? "Bon / Tempo" : "Lunas";

  const mergedLines = mergeMultiLinePosItems(rawLines);
  const items: WhatsAppDraftTransaction[] = [];
  let ignoredLines = 0;

  for (const line of mergedLines) {
    const strippedBullet = line.replace(/^\s*(?:[-*•]+|\d{1,2}[.)])\s*/, "").trim();
    if (!strippedBullet || RECEIPT_NOISE_REGEX.test(strippedBullet)) {
      ignoredLines += 1;
      continue;
    }

    if (!containsReceiptPrice(strippedBullet)) {
      ignoredLines += 1;
      continue;
    }

    // 1. Coba pola struk 2 nominal di kanan: "<item> <qty> <unit>? <harga_satuan> <total>"
    const twoPriceDraft = tryParseTwoPriceReceiptLine(
      strippedBullet,
      {
        date: detectedDate,
        vendor: detectedVendor,
        paymentStatus: defaultStatus,
        categories,
      },
      items.length + 1
    );
    if (twoPriceDraft) {
      items.push(twoPriceDraft);
      continue;
    }

    // 2. Normalisasi pemisah ribuan koma (82,000 -> 82.000) dan tanda * menjadi x sebelum delegasi ke parser chat
    const normalizedForFallback = strippedBullet
      .replace(/(\d),(\d{3})\b/g, "$1.$2")
      .replace(/\s+\*\s+/g, " x ");

    const parsedFallback = parseWhatsAppConversation(normalizedForFallback, {
      fallbackDate: detectedDate,
      categories,
    });

    if (parsedFallback.items.length > 0) {
      for (const item of parsedFallback.items) {
        items.push({
          ...item,
          tempId: `rcpt-${Date.now()}-${items.length + 1}-${Math.random().toString(36).slice(2, 6)}`,
          date: detectedDate,
          vendor: item.vendor || detectedVendor,
          paymentStatus: hasBonCue && item.paymentStatus === "Lunas" ? "Bon / Tempo" : item.paymentStatus,
          notes:
            item.vendor || detectedVendor
              ? `Dari foto nota • ${item.vendor || detectedVendor}`
              : "Dari foto nota",
          sourceLine: line,
        });
      }
    } else {
      ignoredLines += 1;
    }
  }

  return {
    items,
    ignoredLines,
    messageCount: 1,
  };
}

/**
 * Menjalankan OCR lokal di browser menggunakan tesseract.js pada gambar nota yang sudah ditingkatkan kontrasnya.
 */
export async function runReceiptOcr(
  source: File | string,
  onProgress?: (progressPercent: number, statusLabel: string) => void
): Promise<string> {
  onProgress?.(5, "Menyiapkan gambar nota...");
  const preparedImage = await preprocessImageForOcr(source);

  onProgress?.(15, "Memuat mesin OCR (Indonesia & Inggris)...");
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("ind+eng", 1, {
    logger: (msg) => {
      if (msg.status === "recognizing text" && typeof msg.progress === "number") {
        const pct = Math.min(98, Math.max(25, Math.round(25 + msg.progress * 73)));
        onProgress?.(pct, `Membaca teks nota (${pct}%)...`);
      } else if (msg.status === "loading language traineddata") {
        onProgress?.(20, "Mengunduh kamus bahasa OCR...");
      }
    },
  });

  try {
    await worker.setParameters({
      preserve_interword_spaces: "1",
    });
    const result = await worker.recognize(preparedImage, { rotateAuto: true });
    onProgress?.(100, "Selesai membaca nota.");
    return (result.data?.text || "").trim();
  } finally {
    await worker.terminate();
  }
}
