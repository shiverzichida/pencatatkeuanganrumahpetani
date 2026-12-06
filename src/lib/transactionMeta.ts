import { ExpenseItem, IncomeItem } from "@/types/expense";

export const DEFAULT_ACCOUNT = "BCA Audi";
export const DEFAULT_CREATOR = "Nahel";
export const DEFAULT_INCOME_CATEGORY = "Sumber Pemasukan Lainnya";

const INTERNAL_TRANSFER_PATTERN = /\b(transfer\s+internal|transfer\s+antar\s*rekening|pindah\s+buku)\b/i;

export function isInternalTransferExpense(item: ExpenseItem): boolean {
  if (item.isInternalTransfer) return true;
  const text = `${item.category || ""} ${item.itemName || ""} ${item.notes || ""}`;
  return INTERNAL_TRANSFER_PATTERN.test(text);
}

export function isInternalTransferIncome(item: IncomeItem): boolean {
  if (item.isInternalTransfer) return true;
  const text = `${item.category || ""} ${item.description || ""} ${item.notes || ""}`;
  return INTERNAL_TRANSFER_PATTERN.test(text);
}

function extractTag(raw: string, tagName: string): { value: string | undefined; rest: string } {
  const regex = new RegExp(`\\[${tagName}:([^\\]]+)\\]\\s*`, "i");
  const match = raw.match(regex);
  if (!match) return { value: undefined, rest: raw };
  return {
    value: match[1].trim(),
    rest: raw.replace(regex, "").trim(),
  };
}

/**
 * Normalize an expense loaded from Google Sheets (parsing lightweight tags in notes).
 */
export function normalizeExpenseFromSheet(item: ExpenseItem): ExpenseItem {
  let rest = String(item.notes || "");
  const hasBonTag = /\[bon\]/i.test(rest);
  rest = rest.replace(/\[bon\]\s*/gi, "").trim();

  const hasTransferTag = /\[transfer\]/i.test(rest);
  rest = rest.replace(/\[transfer\]\s*/gi, "").trim();

  const acc = extractTag(rest, "AKUN");
  rest = acc.rest;

  const creator = extractTag(rest, "OLEH");
  rest = creator.rest;

  return {
    ...item,
    notes: rest,
    paymentStatus: hasBonTag ? "Bon / Tempo" : item.paymentStatus || "Lunas",
    account: item.account || acc.value || DEFAULT_ACCOUNT,
    createdBy: item.createdBy || creator.value || DEFAULT_CREATOR,
    isInternalTransfer: Boolean(item.isInternalTransfer || hasTransferTag),
  };
}

/**
 * Serialize expense metadata into notes for 100% backward-compatible Google Sheets sync.
 */
export function serializeExpenseForSheet(item: ExpenseItem): ExpenseItem {
  const cleanNotes = String(item.notes || "")
    .replace(/\[bon\]\s*/gi, "")
    .replace(/\[transfer\]\s*/gi, "")
    .replace(/\[AKUN:[^\]]+\]\s*/gi, "")
    .replace(/\[OLEH:[^\]]+\]\s*/gi, "")
    .trim();

  const tags: string[] = [];
  if (item.paymentStatus === "Bon / Tempo") tags.push("[BON]");
  if (item.isInternalTransfer) tags.push("[TRANSFER]");
  if (item.account && item.account !== DEFAULT_ACCOUNT) tags.push(`[AKUN:${item.account}]`);
  if (item.createdBy && item.createdBy !== DEFAULT_CREATOR) tags.push(`[OLEH:${item.createdBy}]`);

  return {
    ...item,
    notes: [...tags, cleanNotes].filter(Boolean).join(" ").trim(),
  };
}

/**
 * Normalize an income loaded from Google Sheets (parsing lightweight tags in notes).
 */
export function normalizeIncomeFromSheet(item: IncomeItem): IncomeItem {
  let rest = String(item.notes || "");
  const hasTransferTag = /\[transfer\]/i.test(rest);
  rest = rest.replace(/\[transfer\]\s*/gi, "").trim();

  const cat = extractTag(rest, "KAT");
  rest = cat.rest;

  const creator = extractTag(rest, "OLEH");
  rest = creator.rest;

  const status = extractTag(rest, "STATUS");
  rest = status.rest;

  const normalizedStatus: "Diterima" | "Tertunda" =
    status.value?.toLowerCase() === "tertunda" || item.paymentStatus === "Tertunda"
      ? "Tertunda"
      : "Diterima";

  return {
    ...item,
    account: item.account || DEFAULT_ACCOUNT,
    category: item.category || cat.value || inferIncomeCategory(item.description),
    paymentStatus: normalizedStatus,
    createdBy: item.createdBy || creator.value || DEFAULT_CREATOR,
    isInternalTransfer: Boolean(item.isInternalTransfer || hasTransferTag),
    notes: rest,
  };
}

/**
 * Serialize income metadata into notes for 100% backward-compatible Google Sheets sync.
 */
export function serializeIncomeForSheet(item: IncomeItem): IncomeItem {
  const cleanNotes = String(item.notes || "")
    .replace(/\[transfer\]\s*/gi, "")
    .replace(/\[KAT:[^\]]+\]\s*/gi, "")
    .replace(/\[OLEH:[^\]]+\]\s*/gi, "")
    .replace(/\[STATUS:[^\]]+\]\s*/gi, "")
    .trim();

  const tags: string[] = [];
  if (item.isInternalTransfer) tags.push("[TRANSFER]");
  if (item.category && item.category !== DEFAULT_INCOME_CATEGORY) {
    tags.push(`[KAT:${item.category}]`);
  }
  if (item.paymentStatus === "Tertunda") {
    tags.push("[STATUS:Tertunda]");
  }
  if (item.createdBy && item.createdBy !== DEFAULT_CREATOR) {
    tags.push(`[OLEH:${item.createdBy}]`);
  }

  return {
    ...item,
    notes: [...tags, cleanNotes].filter(Boolean).join(" ").trim(),
  };
}

export function inferIncomeCategory(description?: string): string {
  const text = (description || "").toLowerCase();
  if (/\b(suami|nahel)\b/.test(text)) return "Dana dari Suami";
  if (/\b(istri|audi)\b/.test(text)) return "Dana dari Istri";
  if (/\b(refund|kembali|retur|pengembalian)\b/.test(text)) {
    return "Pengembalian Dana / Refund";
  }
  if (/\b(modal|tambahan|tahap|tabungan)\b/.test(text)) {
    return "Tambahan Modal Proyek";
  }
  return DEFAULT_INCOME_CATEGORY;
}
