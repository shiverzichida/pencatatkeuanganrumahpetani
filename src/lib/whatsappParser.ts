import { suggestCategoryForItem } from "./quickParser";
import { getTodayDateInput, parseLocalDateKey } from "./utils";

export interface WhatsAppDraftTransaction {
  tempId: string;
  selected: boolean;
  date: string; // YYYY-MM-DD
  category: string; // Selalu dimulai kosong "" sesuai aturan input transaksi
  suggestedCategory?: string;
  itemName: string;
  qty: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  priceMode: "unit" | "total";
  parsedAmount?: number;
  vendor: string;
  paymentStatus: "Lunas" | "Bon / Tempo";
  notes: string;
  sender?: string;
  sourceLine: string;
}

export interface WhatsAppParseResult {
  items: WhatsAppDraftTransaction[];
  ignoredLines: number;
  messageCount: number;
}

export const SAMPLE_WHATSAPP_CHAT = `[26/11/2026, 09.15] Mandor Budi: Beli semen 10 sak @82rb sama pasir 2 pickup @230rb di TB Mitra
[26/11/2026, 09.17] Mandor Budi: <Media omitted>
[26/11/2026, 13.40] Kang Nono: Besi 10mm 15 btg @72.000 = 1.080.000
[26/11/2026, 13.41] Kang Nono: Ongkir truk 150rb
26/11/26, 16.05 - TB Sinar Jaya: Nota bon dulu, paku 5 kg 95rb, kawat bendrat 2 roll @85rb`;

const UNIT_REGEX_STR =
  "pcs|btg|batang|sak|zak|pick\\s*up|pickup|rit|m3|kubik|m2|kg|kilo|lembar|lbr|buah|bj|biji|roll|rol|dus|kotak|box|kaleng|klg|liter|ltr|truk|hari|hr|pekerja|orang|org|paket|pkt|ls|set|unit|pasang|psg|ikat|kodi|meter|mtr|m";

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

const PRICE_TOKEN_STR =
  "(?:rp\\.?\\s*)?(?:\\d{1,3}(?:\\.\\d{3})+|\\d+(?:[.,]\\d+)?\\s*(?:jt|juta|rb|ribu|k)\\b|\\d{4,9}\\b)(?:,-)?";

const MONTH_MAP: Record<string, number> = {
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

interface ParsedMessage {
  date: string;
  sender?: string;
  lines: string[];
}

function stripInvisibleChars(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "");
}

function formatYmd(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const fullYear = year < 100 ? 2000 + year : year;
  if (fullYear < 2000 || fullYear > 2099) return null;
  const d = new Date(fullYear, month - 1, day);
  if (
    d.getFullYear() !== fullYear ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return `${fullYear}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function extractInlineDate(line: string, referenceDate: string): string | null {
  if (/\bkemarin\b/i.test(line)) {
    const ref = parseLocalDateKey(referenceDate) || new Date();
    const yesterday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - 1);
    return getTodayDateInput(yesterday);
  }
  if (/\bhari\s+ini\b/i.test(line)) {
    return getTodayDateInput();
  }

  // DD/MM/YYYY atau DD-MM-YYYY atau tgl DD/MM
  const fullNumeric = line.match(
    /(?:^|\b(?:tgl|tanggal|nota|per)\s+)(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?\b/i
  );
  if (fullNumeric) {
    const refYear = Number((referenceDate || "").slice(0, 4)) || new Date().getFullYear();
    const parsed = formatYmd(
      fullNumeric[3] ? Number(fullNumeric[3]) : refYear,
      Number(fullNumeric[2]),
      Number(fullNumeric[1])
    );
    if (parsed) return parsed;
  }

  const standaloneFullDate = line.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})\b/);
  if (standaloneFullDate) {
    const parsed = formatYmd(
      Number(standaloneFullDate[3]),
      Number(standaloneFullDate[2]),
      Number(standaloneFullDate[1])
    );
    if (parsed) return parsed;
  }

  const monthTextMatch = line.match(
    /\b(\d{1,2})\s+(jan(?:uari)?|feb(?:ruari)?|mar(?:et)?|apr(?:il)?|mei|may|jun(?:i)?|jul(?:i)?|agu(?:stus)?|aug|sep(?:tember)?|okt(?:ober)?|oct|nov(?:ember)?|des(?:ember)?|dec)(?:\s+(\d{4}))?\b/i
  );
  if (monthTextMatch) {
    const month = MONTH_MAP[monthTextMatch[2].toLowerCase()];
    const refYear = Number((referenceDate || "").slice(0, 4)) || new Date().getFullYear();
    const year = monthTextMatch[3] ? Number(monthTextMatch[3]) : refYear;
    if (month) {
      const parsed = formatYmd(year, month, Number(monthTextMatch[1]));
      if (parsed) return parsed;
    }
  }

  return null;
}

function matchWhatsAppHeader(
  line: string,
  fallbackDate: string
): { date: string; sender?: string; body: string } | null {
  // Format 1: [DD/MM/YYYY, HH.mm(.ss) (AM|PM)?] Sender: body
  const m1 = line.match(
    /^\[(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4}),?\s+\d{1,2}[.:]\d{2}(?:[.:]\d{2})?(?:\s*[AP]M)?\]\s*([^:]{1,60}):\s*(.*)$/i
  );
  if (m1) {
    const parsedDate =
      formatYmd(Number(m1[3]), Number(m1[2]), Number(m1[1])) || fallbackDate;
    return { date: parsedDate, sender: m1[4].trim(), body: m1[5].trim() };
  }

  // Format 2: [HH.mm, DD/MM/YYYY] Sender: body (WhatsApp Web copy-paste)
  const m2 = line.match(
    /^\[\d{1,2}[.:]\d{2}(?:[.:]\d{2})?(?:\s*[AP]M)?,\s*(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})\]\s*([^:]{1,60}):\s*(.*)$/i
  );
  if (m2) {
    const parsedDate =
      formatYmd(Number(m2[3]), Number(m2[2]), Number(m2[1])) || fallbackDate;
    return { date: parsedDate, sender: m2[4].trim(), body: m2[5].trim() };
  }

  // Format 3: DD/MM/YY, HH.mm - Sender: body (Android export)
  const m3 = line.match(
    /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4}),?\s+\d{1,2}[.:]\d{2}(?:[.:]\d{2})?(?:\s*[AP]M)?\s*[-–]\s*([^:]{1,60}):\s*(.*)$/i
  );
  if (m3) {
    const parsedDate =
      formatYmd(Number(m3[3]), Number(m3[2]), Number(m3[1])) || fallbackDate;
    return { date: parsedDate, sender: m3[4].trim(), body: m3[5].trim() };
  }

  // Format system message with timestamp (no sender): e.g. "26/11/26, 09.15 - Pesan terenkripsi..."
  const sysHeader = line.match(
    /^(?:\[?\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4},?\s+\d{1,2}[.:]\d{2}(?:[.:]\d{2})?(?:\s*[AP]M)?\]?|\[\d{1,2}[.:]\d{2}(?:\s*[AP]M)?,\s*\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\])\s*[-–]?\s*(.*)$/i
  );
  if (sysHeader) {
    return { date: fallbackDate, sender: undefined, body: sysHeader[1].trim() };
  }

  return null;
}

function isWhatsAppSystemNoise(line: string): boolean {
  const lower = line.toLowerCase().trim();
  if (!lower) return true;
  if (
    /<media omitted>|<media tidak disertakan>|image omitted|video omitted|audio omitted|document omitted|sticker omitted|gif omitted|contact card omitted/i.test(
      lower
    )
  ) {
    return true;
  }
  if (
    /pesan ini (?:telah )?dihapus|anda menghapus pesan ini|this message was deleted|you deleted this message|terenkripsi secara end-to-end|end-to-end encrypted|panggilan suara tak terjawab|missed voice call/i.test(
      lower
    )
  ) {
    return true;
  }
  if (/^null$/i.test(lower)) return true;
  return false;
}

function isBankOrPhoneNoise(line: string): boolean {
  const lower = line.toLowerCase();
  if (
    /\b(?:no\.?\s*rek(?:ening)?|norek|rek\.?|atas nama|a\.?n\.?)\b/i.test(lower) &&
    !/\b(?:rb|ribu|jt|juta|@)\b/i.test(lower)
  ) {
    return true;
  }
  if (/^(?:wa|hp|telp|tlp|no\.?\s*hp)\s*[:.]?\s*0\d{7,}$/i.test(lower.trim())) {
    return true;
  }
  return false;
}

function isSummaryTotalLine(line: string): boolean {
  const cleaned = line.replace(/^\s*(?:[-*•]+|\d{1,2}[.)])\s*/, "").trim();
  return /^(?:grand\s*)?(?:sub\s*)?total\b|^jumlah(?:\s+(?:semua|bayar|tagihan|harga))?\b|^sisa(?:\s+bayar)?\b|^kembalian\b|^saldo\b/i.test(
    cleaned
  );
}

export function parseIndoPriceToken(raw: string): number {
  if (!raw) return 0;
  const original = raw.trim();
  const hasCurrencyOrUnit = /rp|@|jt|juta|rb|ribu|k/i.test(original);
  const clean = original
    .toLowerCase()
    .replace(/^[@at\s]+/, "")
    .replace(/^rp\.?\s*/, "")
    .replace(/,-$/, "")
    .trim();

  if (!clean || /^0\d+$/.test(clean.replace(/[.,]/g, ""))) {
    return 0;
  }

  if (clean.endsWith("jt") || clean.endsWith("juta")) {
    const numStr = clean.replace(/(?:jt|juta)$/g, "").trim().replace(",", ".");
    const num = parseFloat(numStr);
    return !Number.isNaN(num) && num > 0 ? Math.round(num * 1000000) : 0;
  }

  if (clean.endsWith("ribu") || clean.endsWith("rb") || clean.endsWith("k")) {
    const numStr = clean
      .replace(/(?:ribu|rb|k)$/g, "")
      .trim()
      .replace(",", ".");
    const num = parseFloat(numStr);
    return !Number.isNaN(num) && num > 0 ? Math.round(num * 1000) : 0;
  }

  if (/^\d{1,3}(?:\.\d{3})+$/.test(clean)) {
    const num = parseInt(clean.replace(/\./g, ""), 10);
    return num >= 100 ? num : 0;
  }

  if (/^\d{4,9}$/.test(clean)) {
    const num = parseInt(clean, 10);
    if (!hasCurrencyOrUnit && num >= 1990 && num <= 2040) {
      return 0;
    }
    return num >= 100 ? num : 0;
  }

  return 0;
}

function containsPriceToken(text: string): boolean {
  const regex = new RegExp(PRICE_TOKEN_STR, "gi");
  const matches = text.match(regex);
  if (!matches) return false;
  return matches.some((m) => parseIndoPriceToken(m) > 0);
}

function splitMultiItemSegment(segment: string): string[] {
  const separators = [/\s*;\s*/, /\s+\+\s+/, /\s+sama\s+/i, /\s+dan\s+/i, /,\s+/];
  for (const sep of separators) {
    const flags = sep.flags.includes("g") ? sep.flags : `${sep.flags}g`;
    const regex = new RegExp(sep.source, flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(segment)) !== null) {
      const left = segment.slice(0, match.index).trim();
      const right = segment.slice(match.index + match[0].length).trim();
      if (left && right && containsPriceToken(left) && containsPriceToken(right)) {
        return [
          ...splitMultiItemSegment(left),
          ...splitMultiItemSegment(right),
        ];
      }
    }
  }
  return [segment];
}

function normalizeUnit(rawUnit?: string, itemName = ""): string {
  if (!rawUnit || !rawUnit.trim()) {
    if (/cerucuk|besi|kayu|pipa/i.test(itemName)) return "btg";
    if (/semen|mortar/i.test(itemName)) return "sak";
    if (/pasir|batu|tanah/i.test(itemName)) return "pick up";
    if (/konsumsi|makan|minum|kopi|snack/i.test(itemName)) return "paket";
    return "pcs";
  }
  const clean = rawUnit.toLowerCase().replace(/\s+/g, "");
  return UNIT_MAP[clean] || rawUnit.toLowerCase().trim();
}

function extractVendorCue(text: string): { vendor: string; cleanedText: string } {
  const trailingMatch = text.match(
    /\s+(?:di|dari|ke)\s+((?:TB|Toko(?:\s+Bangunan)?|UD|Depot|Warung|CV|PT|Pak|Bang|Kang|Mas)\s+[A-Za-z0-9\s.'-]{2,40})$/i
  );
  if (trailingMatch) {
    return {
      vendor: trailingMatch[1].trim(),
      cleanedText: text.slice(0, trailingMatch.index).trim(),
    };
  }
  return { vendor: "", cleanedText: text };
}

function extractMessageLevelVendor(line: string): string {
  const m = line.match(
    /(?:nota(?:\s+dari)?|beli\s+di|belanja\s+di|dari|di)\s+((?:TB|Toko(?:\s+Bangunan)?|UD|Depot|Warung|CV|PT)\s+[A-Za-z0-9\s.'-]{2,40})/i
  );
  if (m) return m[1].trim();
  const direct = line.match(
    /^\s*((?:TB|Toko\s+Bangunan|UD|Depot)\s+[A-Za-z0-9\s.'-]{2,40})\s*[:\-]?$/i
  );
  return direct ? direct[1].trim() : "";
}

function cleanItemTitle(raw: string): string {
  let s = raw
    .replace(/^\s*(?:[-*•]+|\d{1,2}[.)])\s*/, "")
    .replace(/\((?:lunas|bon|tempo|cash|tunai)\)/gi, "")
    .replace(/\b(?:bon\s*dulu|tempo|lunas|cash|tunai)\b/gi, "")
    .replace(/^[,.:;\-–\s]+|[,.:;\-–\s]+$/g, "")
    .trim();

  const strippedPrefix = s
    .replace(
      /^(?:tolong\s+|mohon\s+)?(?:catetin|catatkan|catat|inputkan|input|masukin|masukkan)\s+/i,
      ""
    )
    .replace(/^(?:tadi|td|barusan|kemarin|hari ini|info)\s+/i, "")
    .replace(/^(?:udah|sudah|sdh)\s+(?:beli|belanja|order|pesan|ambil)\s+/i, "")
    .replace(/^(?:beli|pembelian|belanja|order|pesan|ambil|tambahan)\s+/i, "")
    .trim();

  if (strippedPrefix.length >= 2) {
    s = strippedPrefix;
  }

  s = s.replace(/\s+/g, " ").trim();
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function parseSingleExpenseSegment(
  rawSegment: string,
  context: {
    date: string;
    sender?: string;
    messageVendor: string;
    lineVendor: string;
    defaultStatus: "Lunas" | "Bon / Tempo";
    categories: string[];
  },
  index: number
): WhatsAppDraftTransaction | null {
  let working = rawSegment
    .replace(/^\s*(?:[-*•]+|\d{1,2}[.)])\s*/, "")
    .trim();
  if (!working || isWhatsAppSystemNoise(working) || isBankOrPhoneNoise(working)) {
    return null;
  }

  let status: "Lunas" | "Bon / Tempo" = context.defaultStatus;
  if (/\b(lunas|cash|tunai|sudah\s*bayar|udah\s*bayar)\b/i.test(working)) {
    status = "Lunas";
  } else if (/\b(bon\s*dulu|bon\b|tempo|belum\s*(?:di)?bayar|hutang|utang|kasbon)\b/i.test(working)) {
    status = "Bon / Tempo";
  }

  const vendorExtracted = extractVendorCue(working);
  const vendor =
    vendorExtracted.vendor || context.lineVendor || context.messageVendor || "";
  working = vendorExtracted.cleanedText;

  // Strip trailing status notes before parsing prices
  working = working
    .replace(/\s*\((?:lunas|bon(?:\s*dulu)?|tempo|cash|tunai)\)\s*$/i, "")
    .replace(/\s*[-–,]?\s*\b(?:bon\s*dulu|tempo|lunas|cash|tunai)\b\s*$/i, "")
    .trim();

  // Strip leading context tags like "Nota bon dulu,"
  working = working
    .replace(/^(?:nota\s+)?(?:bon\s*dulu|tempo|lunas)[,:\s-]+/i, "")
    .trim();

  let itemName = "";
  let qty = 1;
  let unit = "ls";
  let unitPrice = 0;
  let totalPrice = 0;
  let priceMode: "unit" | "total" = "total";
  let parsedAmount = 0;
  let matched = false;

  // 1. Equation: <item> <qty> <unit>? (@|x|×|per) <unitPrice> (=|total|jd|jadi) <totalPrice>
  const eqRegex = new RegExp(
    `^(.*?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_REGEX_STR})?\\s*(?:@|x|×|per)\\s*(${PRICE_TOKEN_STR})\\s*(?:=|total|jd|jadi)\\s*(${PRICE_TOKEN_STR})$`,
    "i"
  );
  const mEq = working.match(eqRegex);
  if (mEq) {
    const uPrice = parseIndoPriceToken(mEq[4]);
    const tPrice = parseIndoPriceToken(mEq[5]);
    const parsedQty = parseFloat(mEq[2].replace(",", "."));
    if (!Number.isNaN(parsedQty) && parsedQty > 0 && (uPrice > 0 || tPrice > 0)) {
      itemName = cleanItemTitle(mEq[1]);
      qty = parsedQty;
      unit = normalizeUnit(mEq[3], itemName);
      unitPrice = uPrice > 0 ? uPrice : Math.round(tPrice / parsedQty);
      totalPrice = tPrice > 0 ? tPrice : Math.round(parsedQty * unitPrice);
      priceMode = "unit";
      parsedAmount = unitPrice;
      matched = true;
    }
  }

  // 2. Explicit unit price (item-first): <item> <qty> <unit>? (@|x|×|per|harga) <unitPrice>
  if (!matched) {
    const unitFirstRegex = new RegExp(
      `^(.*?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_REGEX_STR})?\\s*(?:@|x|×|per|harga)\\s*(${PRICE_TOKEN_STR})$`,
      "i"
    );
    const mUnit = working.match(unitFirstRegex);
    if (mUnit) {
      const uPrice = parseIndoPriceToken(mUnit[4]);
      const parsedQty = parseFloat(mUnit[2].replace(",", "."));
      if (!Number.isNaN(parsedQty) && parsedQty > 0 && uPrice > 0) {
        itemName = cleanItemTitle(mUnit[1]);
        qty = parsedQty;
        unit = normalizeUnit(mUnit[3], itemName);
        unitPrice = uPrice;
        totalPrice = Math.round(parsedQty * uPrice);
        priceMode = "unit";
        parsedAmount = uPrice;
        matched = true;
      }
    }
  }

  // 3. Qty-first: <qty> <unit> <item> ... <price>
  if (!matched) {
    const qtyFirstUnitPrice = new RegExp(
      `^(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_REGEX_STR})\\s+(.*?)\\s+(?:@|x|×|per|harga)\\s*(${PRICE_TOKEN_STR})$`,
      "i"
    );
    const mQtyUnit = working.match(qtyFirstUnitPrice);
    if (mQtyUnit) {
      const parsedQty = parseFloat(mQtyUnit[1].replace(",", "."));
      const uPrice = parseIndoPriceToken(mQtyUnit[4]);
      if (!Number.isNaN(parsedQty) && parsedQty > 0 && uPrice > 0) {
        itemName = cleanItemTitle(mQtyUnit[3]);
        qty = parsedQty;
        unit = normalizeUnit(mQtyUnit[2], itemName);
        unitPrice = uPrice;
        totalPrice = Math.round(parsedQty * uPrice);
        priceMode = "unit";
        parsedAmount = uPrice;
        matched = true;
      }
    }
  }

  if (!matched) {
    const qtyFirstTotal = new RegExp(
      `^(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_REGEX_STR})\\s+(.*?)\\s+(?:total|:|-|sebesar)?\\s*(${PRICE_TOKEN_STR})$`,
      "i"
    );
    const mQtyTotal = working.match(qtyFirstTotal);
    if (mQtyTotal) {
      const parsedQty = parseFloat(mQtyTotal[1].replace(",", "."));
      const tPrice = parseIndoPriceToken(mQtyTotal[4]);
      if (!Number.isNaN(parsedQty) && parsedQty > 0 && tPrice > 0) {
        itemName = cleanItemTitle(mQtyTotal[3]);
        qty = parsedQty;
        unit = normalizeUnit(mQtyTotal[2], itemName);
        totalPrice = tPrice;
        unitPrice = Math.round(tPrice / parsedQty);
        priceMode = parsedQty === 1 ? "unit" : "total";
        parsedAmount = tPrice;
        matched = true;
      }
    }
  }

  // 4. Item + qty + unit + bare price: <item> <qty> <unit> <price>
  if (!matched) {
    const itemQtyTotal = new RegExp(
      `^(.*?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_REGEX_STR})\\s*(?:total|:|-)?\\s*(${PRICE_TOKEN_STR})$`,
      "i"
    );
    const mItemQty = working.match(itemQtyTotal);
    if (mItemQty) {
      const parsedQty = parseFloat(mItemQty[2].replace(",", "."));
      const tPrice = parseIndoPriceToken(mItemQty[4]);
      if (!Number.isNaN(parsedQty) && parsedQty > 0 && tPrice > 0) {
        itemName = cleanItemTitle(mItemQty[1]);
        qty = parsedQty;
        unit = normalizeUnit(mItemQty[3], itemName);
        totalPrice = tPrice;
        unitPrice = Math.round(tPrice / parsedQty);
        priceMode = parsedQty === 1 ? "unit" : "total";
        parsedAmount = tPrice;
        matched = true;
      }
    }
  }

  // 5. Lump-sum item + price: <item> <price>
  if (!matched) {
    const lumpRegex = new RegExp(
      `^(.*?)\\s*(?::|-|@|total|sebesar|senilai)?\\s*(${PRICE_TOKEN_STR})$`,
      "i"
    );
    const mLump = working.match(lumpRegex);
    if (mLump) {
      const tPrice = parseIndoPriceToken(mLump[2]);
      const cleanedTitle = cleanItemTitle(mLump[1]);
      if (cleanedTitle && tPrice > 0) {
        itemName = cleanedTitle;
        qty = 1;
        unit = /konsumsi|makan|minum|kopi|snack|gorengan/i.test(cleanedTitle)
          ? "paket"
          : "ls";
        unitPrice = tPrice;
        totalPrice = tPrice;
        priceMode = "total";
        parsedAmount = tPrice;
        matched = true;
      }
    }
  }

  if (!matched || !itemName || totalPrice <= 0) {
    return null;
  }

  const suggestedCategory = suggestCategoryForItem(itemName, context.categories);
  const noteParts: string[] = [];
  if (context.sender) {
    noteParts.push(`Dari WA: ${context.sender}`);
  } else {
    noteParts.push("Dari chat WhatsApp");
  }

  return {
    tempId: `wa-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    selected: true,
    date: context.date,
    category: "", // Wajib kosong agar dipilih sadar oleh user
    suggestedCategory,
    itemName,
    qty,
    unit,
    unitPrice,
    totalPrice,
    priceMode,
    parsedAmount,
    vendor,
    paymentStatus: status,
    notes: noteParts.join(" • "),
    sender: context.sender,
    sourceLine: rawSegment.trim(),
  };
}

export function parseWhatsAppConversation(
  rawText: string,
  options: { fallbackDate?: string; categories?: string[] } = {}
): WhatsAppParseResult {
  const fallbackDate = options.fallbackDate || getTodayDateInput();
  const categories = options.categories || [];
  const cleanedRaw = stripInvisibleChars(rawText || "").replace(/\r\n?/g, "\n");
  const lines = cleanedRaw.split("\n");

  const messages: ParsedMessage[] = [];
  let activeMessage: ParsedMessage | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const header = matchWhatsAppHeader(trimmed, fallbackDate);
    if (header) {
      activeMessage = {
        date: header.date,
        sender: header.sender,
        lines: header.body ? [header.body] : [],
      };
      messages.push(activeMessage);
    } else {
      if (!activeMessage) {
        activeMessage = {
          date: fallbackDate,
          lines: [],
        };
        messages.push(activeMessage);
      }
      activeMessage.lines.push(trimmed);
    }
  }

  const items: WhatsAppDraftTransaction[] = [];
  let ignoredLines = 0;

  for (const msg of messages) {
    let workingDate = msg.date || fallbackDate;
    let messageVendor = "";
    const msgJoined = msg.lines.join(" ");
    const msgBon = /\b(bon\s*dulu|tempo|belum\s*(?:di)?bayar|hutang|utang|kasbon)\b/i.test(
      msgJoined
    ) && !/\b(lunas|sudah\s*bayar|udah\s*bayar)\b/i.test(msgJoined);
    const defaultStatus: "Lunas" | "Bon / Tempo" = msgBon ? "Bon / Tempo" : "Lunas";
    let messageItemCount = 0;

    for (const line of msg.lines) {
      if (isWhatsAppSystemNoise(line) || isBankOrPhoneNoise(line)) {
        ignoredLines += 1;
        continue;
      }

      const inlineDate = extractInlineDate(line, workingDate);
      if (inlineDate) {
        workingDate = inlineDate;
      }

      if (!containsPriceToken(line)) {
        const vCue = extractMessageLevelVendor(line);
        if (vCue) messageVendor = vCue;
        ignoredLines += 1;
        continue;
      }

      if (isSummaryTotalLine(line) && (messageItemCount > 0 || items.length > 0)) {
        ignoredLines += 1;
        continue;
      }

      const lineVendorCue = extractVendorCue(line).vendor;
      const segments = splitMultiItemSegment(line);
      let lineMatchedAny = false;

      for (const seg of segments) {
        if (isSummaryTotalLine(seg) && (messageItemCount > 0 || items.length > 0)) {
          ignoredLines += 1;
          continue;
        }
        const draft = parseSingleExpenseSegment(
          seg,
          {
            date: workingDate,
            sender: msg.sender,
            messageVendor,
            lineVendor: lineVendorCue,
            defaultStatus,
            categories,
          },
          items.length + 1
        );
        if (draft) {
          items.push(draft);
          messageItemCount += 1;
          lineMatchedAny = true;
        } else {
          ignoredLines += 1;
        }
      }

      if (!lineMatchedAny && segments.length === 0) {
        ignoredLines += 1;
      }
    }
  }

  return {
    items,
    ignoredLines,
    messageCount: messages.length,
  };
}
