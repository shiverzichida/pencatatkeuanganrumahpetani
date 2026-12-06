import { ExpenseItem, IncomeItem } from "@/types/expense";
import { formatDateDMonthY, formatDateIndo, getDateKey } from "@/lib/utils";

export type TransactionSearchType = "ALL" | "EXPENSE" | "INCOME";
export type TransactionStatusFilter = "ALL" | "Lunas" | "Bon";
export type TransactionSortBy = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";

export interface TransactionSearchFilters {
  query: string;
  type: TransactionSearchType;
  status: TransactionStatusFilter;
  category: string;
  dateFrom: string;
  dateTo: string;
  sortBy: TransactionSortBy;
}

export interface UnifiedTransactionHit {
  kind: "expense" | "income";
  id: string;
  date: string;
  dateKey: string;
  title: string;
  subtitle: string;
  category: string;
  amount: number;
  paymentStatus?: "Lunas" | "Bon / Tempo";
  expense?: ExpenseItem;
  income?: IncomeItem;
}

export interface UnitQuantitySummary {
  unit: string;
  qty: number;
}

export function normalizeDigits(input: string): string {
  return input.replace(/[^\d]/g, "");
}

/**
 * Checks whether an ExpenseItem matches a free-text query across:
 * itemName, vendor, category, notes, paymentStatus, formatted/raw dates, and totalPrice.
 */
export function matchesExpenseQuery(item: ExpenseItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const dateKey = getDateKey(item.date);
  const dateShort = formatDateDMonthY(item.date).toLowerCase();
  const dateLong = formatDateIndo(item.date).toLowerCase();
  const statusText = (item.paymentStatus || "Lunas").toLowerCase();
  const amountNum = Number(item.totalPrice) || 0;
  const amountStr = String(amountNum);

  const haystack = [
    item.itemName || "",
    item.vendor || "",
    item.category || "",
    item.notes || "",
    item.account || "BCA Audi",
    item.createdBy || "Nahel",
    item.unit || "",
    statusText,
    dateKey,
    dateShort,
    dateLong,
    amountStr,
  ]
    .join(" ")
    .toLowerCase();

  // Support multi-word AND matching (e.g. "semen sinar" matches item + vendor)
  const tokens = q.split(/\s+/).filter(Boolean);
  const queryDigits = normalizeDigits(q);

  return tokens.every((token) => {
    if (haystack.includes(token)) return true;
    const tokenDigits = normalizeDigits(token);
    if (tokenDigits.length >= 3 && amountStr.includes(tokenDigits)) return true;
    return false;
  }) || (queryDigits.length >= 4 && amountStr.includes(queryDigits));
}

export function matchesIncomeQuery(item: IncomeItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const dateKey = getDateKey(item.date);
  const dateShort = formatDateDMonthY(item.date).toLowerCase();
  const dateLong = formatDateIndo(item.date).toLowerCase();
  const amountNum = Number(item.amount) || 0;
  const amountStr = String(amountNum);

  const haystack = [
    item.description || "",
    item.category || "Sumber Pemasukan Lainnya",
    item.account || "BCA Audi",
    item.createdBy || "Nahel",
    item.paymentStatus || "Diterima",
    item.notes || "",
    "pemasukan uang masuk saldo bca",
    dateKey,
    dateShort,
    dateLong,
    amountStr,
  ]
    .join(" ")
    .toLowerCase();

  const tokens = q.split(/\s+/).filter(Boolean);
  const queryDigits = normalizeDigits(q);

  return tokens.every((token) => {
    if (haystack.includes(token)) return true;
    const tokenDigits = normalizeDigits(token);
    if (tokenDigits.length >= 3 && amountStr.includes(tokenDigits)) return true;
    return false;
  }) || (queryDigits.length >= 4 && amountStr.includes(queryDigits));
}

export function isWithinDateRange(
  dateKey: string,
  dateFrom?: string,
  dateTo?: string
): boolean {
  if (!dateFrom && !dateTo) return true;
  if (dateKey === "unknown") return false;
  if (dateFrom && dateKey < dateFrom) return false;
  if (dateTo && dateKey > dateTo) return false;
  return true;
}

export function searchTransactions(
  expenses: ExpenseItem[],
  incomes: IncomeItem[],
  filters: TransactionSearchFilters
): {
  results: UnifiedTransactionHit[];
  totalExpenseAmount: number;
  totalIncomeAmount: number;
  unpaidAmount: number;
  unitSummaries: UnitQuantitySummary[];
} {
  const hits: UnifiedTransactionHit[] = [];
  const matchedExpenses: ExpenseItem[] = [];

  if (filters.type === "ALL" || filters.type === "EXPENSE") {
    for (const item of expenses) {
      const dateKey = getDateKey(item.date);
      if (!isWithinDateRange(dateKey, filters.dateFrom, filters.dateTo)) continue;
      if (filters.category !== "ALL" && item.category !== filters.category) continue;
      if (filters.status === "Bon" && item.paymentStatus !== "Bon / Tempo") continue;
      if (
        filters.status === "Lunas" &&
        item.paymentStatus === "Bon / Tempo"
      ) {
        continue;
      }
      if (!matchesExpenseQuery(item, filters.query)) continue;

      matchedExpenses.push(item);
      hits.push({
        kind: "expense",
        id: item.id,
        date: item.date,
        dateKey,
        title: item.itemName || "Pengeluaran",
        subtitle: item.vendor ? `${item.vendor} • ${item.category || "Tanpa Kategori"}` : item.category || "Tanpa Kategori",
        category: item.category || "Tanpa Kategori",
        amount: Number(item.totalPrice) || 0,
        paymentStatus: item.paymentStatus || "Lunas",
        expense: item,
      });
    }
  }

  const includeIncomes =
    (filters.type === "ALL" || filters.type === "INCOME") &&
    filters.category === "ALL" &&
    filters.status === "ALL";

  let totalIncomeAmount = 0;
  if (includeIncomes) {
    for (const inc of incomes) {
      const dateKey = getDateKey(inc.date);
      if (!isWithinDateRange(dateKey, filters.dateFrom, filters.dateTo)) continue;
      if (!matchesIncomeQuery(inc, filters.query)) continue;

      const amount = Number(inc.amount) || 0;
      totalIncomeAmount += amount;
      hits.push({
        kind: "income",
        id: inc.id,
        date: inc.date,
        dateKey,
        title: inc.description || "Dana Masuk",
        subtitle: inc.notes
          ? `${inc.account || "BCA Audi"} • ${inc.notes}`
          : inc.account || "BCA Audi",
        category: "Uang Masuk",
        amount,
        income: inc,
      });
    }
  }

  hits.sort((a, b) => {
    if (filters.sortBy === "amount_desc") {
      if (b.amount !== a.amount) return b.amount - a.amount;
    } else if (filters.sortBy === "amount_asc") {
      if (a.amount !== b.amount) return a.amount - b.amount;
    }

    if (a.dateKey === "unknown" && b.dateKey !== "unknown") return 1;
    if (b.dateKey === "unknown" && a.dateKey !== "unknown") return -1;
    if (a.dateKey !== b.dateKey) {
      return filters.sortBy === "date_asc"
        ? a.dateKey.localeCompare(b.dateKey)
        : b.dateKey.localeCompare(a.dateKey);
    }
    return filters.sortBy === "date_asc"
      ? (a.id || "").localeCompare(b.id || "")
      : (b.id || "").localeCompare(a.id || "");
  });

  let totalExpenseAmount = 0;
  let unpaidAmount = 0;
  const unitMap: Record<string, UnitQuantitySummary> = {};

  for (const exp of matchedExpenses) {
    const price = Number(exp.totalPrice) || 0;
    totalExpenseAmount += price;
    if (exp.paymentStatus === "Bon / Tempo") {
      unpaidAmount += price;
    }
    const qty = Number(exp.qty) || 0;
    if (qty > 0) {
      const unit = ((exp.unit || "pcs").trim() || "pcs").toLowerCase();
      if (!unitMap[unit]) {
        unitMap[unit] = { unit, qty: 0 };
      }
      unitMap[unit].qty += qty;
    }
  }

  const unitSummaries = Object.values(unitMap).sort((a, b) => b.qty - a.qty);

  return {
    results: hits,
    totalExpenseAmount,
    totalIncomeAmount,
    unpaidAmount,
    unitSummaries,
  };
}

/**
 * Generates dynamic quick search suggestions from actual recorded vendors & item keywords.
 */
export function buildSearchSuggestions(expenses: ExpenseItem[]): string[] {
  const vendorCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();

  for (const item of expenses) {
    const vendor = (item.vendor || "").trim();
    if (vendor && vendor.length >= 3) {
      vendorCounts.set(vendor, (vendorCounts.get(vendor) || 0) + 1);
    }
    const cat = (item.category || "").trim();
    if (cat) {
      categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
    }
  }

  const topVendors = Array.from(vendorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([v]) => v);

  const topCategories = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([c]) => c);

  return Array.from(new Set([...topVendors, ...topCategories])).slice(0, 6);
}
