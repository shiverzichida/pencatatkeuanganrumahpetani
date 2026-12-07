"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  ScanText,
  MessageSquareText,
  Search,
  SlidersHorizontal,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Edit3,
  Trash2,
  Copy,
  Printer,
  ExternalLink,
  RotateCcw,
  User,
  Wallet,
  Lock,
} from "lucide-react";
import {
  ExpenseItem,
  INCOME_CATEGORIES,
  IncomeItem,
} from "@/types/expense";
import { ReceiptModal } from "@/components/ReceiptModal";
import { ProjectFinancialMetrics } from "@/lib/projectMetrics";
import { CategoryPill } from "@/components/CategoryIcon";
import {
  DEFAULT_ACCOUNT,
  DEFAULT_CREATOR,
  inferIncomeCategory,
  isInternalTransferExpense,
  isInternalTransferIncome,
} from "@/lib/transactionMeta";
import {
  TransactionSortBy,
  isWithinDateRange,
  matchesExpenseQuery,
  matchesIncomeQuery,
} from "@/lib/transactionSearch";
import {
  formatDayGroupMeta,
  formatRupiah,
  getDateKey,
  getTodayDateInput,
} from "@/lib/utils";

export type FinanceSubTab = "expenses" | "incomes";

interface ExpenseDayGroup {
  dateKey: string;
  items: ExpenseItem[];
  totalAmount: number;
  unpaidAmount: number;
}

interface IncomeDayGroup {
  dateKey: string;
  items: IncomeItem[];
  totalAmount: number;
}

interface FinanceSectionProps {
  activeSubTab: FinanceSubTab;
  onChangeSubTab: (tab: FinanceSubTab) => void;
  expenses: ExpenseItem[];
  incomes: IncomeItem[];
  categories: string[];
  metrics: ProjectFinancialMetrics;
  isLoading: boolean;
  externalStatusFilter?: "ALL" | "Lunas" | "Bon";
  externalSearchTerm?: string;
  externalCategoryFilter?: string;
  externalDateFrom?: string;
  externalDateTo?: string;
  filterTrigger?: number;
  onAddExpense: () => void;
  onEditExpense: (item: ExpenseItem) => void;
  onDuplicateExpense?: (item: ExpenseItem) => Promise<void> | void;
  onDeleteExpense: (id: string) => Promise<void>;
  onTogglePaymentStatus: (item: ExpenseItem) => void;
  onOpenIncomeModal: (editingItem?: IncomeItem | null) => void;
  onDeleteIncome: (id: string) => Promise<void>;
  onOpenReceiptImport: () => void;
  onOpenWhatsAppImport: () => void;
  isAdmin?: boolean;
  onRequestLogin?: (reason: string) => void;
}

export const FinanceSection: React.FC<FinanceSectionProps> = ({
  activeSubTab,
  onChangeSubTab,
  expenses,
  incomes,
  categories,
  metrics,
  isLoading,
  externalStatusFilter,
  externalSearchTerm,
  externalCategoryFilter,
  externalDateFrom,
  externalDateTo,
  filterTrigger,
  onAddExpense,
  onEditExpense,
  onDuplicateExpense,
  onDeleteExpense,
  onTogglePaymentStatus,
  onOpenIncomeModal,
  onDeleteIncome,
  onOpenReceiptImport,
  onOpenWhatsAppImport,
  isAdmin = true,
  onRequestLogin,
}) => {
  // Shared Top Controls (Search + Collapsible Filter/Date Panel)
  const [searchTerm, setSearchTerm] = useState(externalSearchTerm || "");
  const [dateFrom, setDateFrom] = useState(externalDateFrom || "");
  const [dateTo, setDateTo] = useState(externalDateTo || "");
  const [showFilters, setShowFilters] = useState(
    Boolean(externalDateFrom || externalDateTo)
  );
  const [todayKey, setTodayKey] = useState<string>("");

  // Per-tab Filters & Sorting
  const [expenseStatus, setExpenseStatus] = useState<"ALL" | "Lunas" | "Bon">(
    externalStatusFilter || "ALL"
  );
  const [expenseCategory, setExpenseCategory] = useState<string>(
    externalCategoryFilter || "ALL"
  );
  const [expenseSort, setExpenseSort] = useState<TransactionSortBy>("date_desc");

  const [incomeCategory, setIncomeCategory] = useState<string>("ALL");
  const [incomeStatus, setIncomeStatus] = useState<"ALL" | "Diterima" | "Tertunda">(
    "ALL"
  );
  const [incomeSort, setIncomeSort] = useState<TransactionSortBy>("date_desc");

  // Receipt previews for expenses
  const [activeReceiptImage, setActiveReceiptImage] = useState<string | null>(null);
  const [selectedKuitansiItem, setSelectedKuitansiItem] = useState<ExpenseItem | null>(
    null
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTodayKey(getTodayDateInput());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!filterTrigger) return;
    const timer = window.setTimeout(() => {
      if (externalStatusFilter !== undefined) setExpenseStatus(externalStatusFilter);
      if (externalSearchTerm !== undefined) setSearchTerm(externalSearchTerm);
      if (externalCategoryFilter !== undefined) setExpenseCategory(externalCategoryFilter);
      if (externalDateFrom !== undefined) setDateFrom(externalDateFrom);
      if (externalDateTo !== undefined) setDateTo(externalDateTo);
      if (externalDateFrom || externalDateTo) setShowFilters(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    externalStatusFilter,
    externalSearchTerm,
    externalCategoryFilter,
    externalDateFrom,
    externalDateTo,
    filterTrigger,
  ]);

  const filteredExpenses = useMemo(() => {
    const list = expenses.filter((item) => {
      if (!matchesExpenseQuery(item, searchTerm)) return false;
      if (!isWithinDateRange(getDateKey(item.date), dateFrom, dateTo)) return false;
      if (expenseCategory !== "ALL" && item.category !== expenseCategory) return false;
      if (expenseStatus === "Bon" && item.paymentStatus !== "Bon / Tempo") return false;
      if (expenseStatus === "Lunas" && item.paymentStatus === "Bon / Tempo") {
        return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      const amtA = Number(a.totalPrice) || 0;
      const amtB = Number(b.totalPrice) || 0;
      if (expenseSort === "amount_desc" && amtB !== amtA) return amtB - amtA;
      if (expenseSort === "amount_asc" && amtA !== amtB) return amtA - amtB;

      const keyA = getDateKey(a.date);
      const keyB = getDateKey(b.date);
      if (keyA === "unknown" && keyB !== "unknown") return 1;
      if (keyB === "unknown" && keyA !== "unknown") return -1;
      if (keyA !== keyB) {
        return expenseSort === "date_asc"
          ? keyA.localeCompare(keyB)
          : keyB.localeCompare(keyA);
      }
      return expenseSort === "date_asc"
        ? (a.id || "").localeCompare(b.id || "")
        : (b.id || "").localeCompare(a.id || "");
    });
  }, [expenses, searchTerm, dateFrom, dateTo, expenseCategory, expenseStatus, expenseSort]);

  const expenseDayGroups = useMemo<ExpenseDayGroup[]>(() => {
    const map = new Map<string, ExpenseDayGroup>();
    for (const item of filteredExpenses) {
      const dateKey = getDateKey(item.date);
      let group = map.get(dateKey);
      if (!group) {
        group = { dateKey, items: [], totalAmount: 0, unpaidAmount: 0 };
        map.set(dateKey, group);
      }
      group.items.push(item);
      if (!isInternalTransferExpense(item)) {
        const price = Number(item.totalPrice) || 0;
        group.totalAmount += price;
        if (item.paymentStatus === "Bon / Tempo") {
          group.unpaidAmount += price;
        }
      }
    }
    const groups = Array.from(map.values());
    if (expenseSort === "amount_desc") {
      groups.sort((a, b) => b.totalAmount - a.totalAmount);
    } else if (expenseSort === "amount_asc") {
      groups.sort((a, b) => a.totalAmount - b.totalAmount);
    } else {
      groups.sort((a, b) => {
        if (a.dateKey === "unknown" && b.dateKey !== "unknown") return 1;
        if (b.dateKey === "unknown" && a.dateKey !== "unknown") return -1;
        return expenseSort === "date_asc"
          ? a.dateKey.localeCompare(b.dateKey)
          : b.dateKey.localeCompare(a.dateKey);
      });
    }
    return groups;
  }, [filteredExpenses, expenseSort]);

  const filteredIncomes = useMemo(() => {
    const list = incomes.filter((inc) => {
      if (!matchesIncomeQuery(inc, searchTerm)) return false;
      if (!isWithinDateRange(getDateKey(inc.date), dateFrom, dateTo)) return false;
      const cat = inc.category || inferIncomeCategory(inc.description);
      if (incomeCategory !== "ALL" && cat !== incomeCategory) return false;
      const status = inc.paymentStatus || "Diterima";
      if (incomeStatus !== "ALL" && status !== incomeStatus) return false;
      return true;
    });

    return list.sort((a, b) => {
      const amtA = Number(a.amount) || 0;
      const amtB = Number(b.amount) || 0;
      if (incomeSort === "amount_desc" && amtB !== amtA) return amtB - amtA;
      if (incomeSort === "amount_asc" && amtA !== amtB) return amtA - amtB;

      const keyA = getDateKey(a.date);
      const keyB = getDateKey(b.date);
      if (keyA === "unknown" && keyB !== "unknown") return 1;
      if (keyB === "unknown" && keyA !== "unknown") return -1;
      if (keyA !== keyB) {
        return incomeSort === "date_asc"
          ? keyA.localeCompare(keyB)
          : keyB.localeCompare(keyA);
      }
      return incomeSort === "date_asc"
        ? (a.id || "").localeCompare(b.id || "")
        : (b.id || "").localeCompare(a.id || "");
    });
  }, [incomes, searchTerm, dateFrom, dateTo, incomeCategory, incomeStatus, incomeSort]);

  const incomeDayGroups = useMemo<IncomeDayGroup[]>(() => {
    const map = new Map<string, IncomeDayGroup>();
    for (const item of filteredIncomes) {
      const dateKey = getDateKey(item.date);
      let group = map.get(dateKey);
      if (!group) {
        group = { dateKey, items: [], totalAmount: 0 };
        map.set(dateKey, group);
      }
      group.items.push(item);
      if (!isInternalTransferIncome(item)) {
        group.totalAmount += Number(item.amount) || 0;
      }
    }
    const groups = Array.from(map.values());
    if (incomeSort === "amount_desc") {
      groups.sort((a, b) => b.totalAmount - a.totalAmount);
    } else if (incomeSort === "amount_asc") {
      groups.sort((a, b) => a.totalAmount - b.totalAmount);
    } else {
      groups.sort((a, b) => {
        if (a.dateKey === "unknown" && b.dateKey !== "unknown") return 1;
        if (b.dateKey === "unknown" && a.dateKey !== "unknown") return -1;
        return incomeSort === "date_asc"
          ? a.dateKey.localeCompare(b.dateKey)
          : b.dateKey.localeCompare(a.dateKey);
      });
    }
    return groups;
  }, [filteredIncomes, incomeSort]);

  const filteredExpenseTotal = useMemo(
    () =>
      filteredExpenses
        .filter((e) => !isInternalTransferExpense(e))
        .reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0),
    [filteredExpenses]
  );

  const filteredIncomeTotal = useMemo(
    () =>
      filteredIncomes
        .filter((i) => !isInternalTransferIncome(i))
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [filteredIncomes]
  );

  const filteredUnitTotals = useMemo(() => {
    const acc: Record<string, { unit: string; qty: number }> = {};
    for (const item of filteredExpenses) {
      const qty = Number(item.qty) || 0;
      if (qty <= 0) continue;
      const key = ((item.unit || "pcs").trim() || "pcs").toLowerCase();
      if (!acc[key]) acc[key] = { unit: key, qty: 0 };
      acc[key].qty += qty;
    }
    return Object.values(acc).sort((a, b) => b.qty - a.qty);
  }, [filteredExpenses]);

  const incomeCategoryOptions = useMemo(() => {
    const set = new Set<string>(INCOME_CATEGORIES);
    incomes.forEach((inc) => {
      const cat = inc.category || inferIncomeCategory(inc.description);
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [incomes]);

  const totalTransactionsCount = expenses.length + incomes.length;
  const hasDateFilter = Boolean(dateFrom || dateTo);

  const activeFilterCount =
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (activeSubTab === "expenses"
      ? (expenseCategory !== "ALL" ? 1 : 0) +
        (expenseStatus !== "ALL" ? 1 : 0) +
        (expenseSort !== "date_desc" ? 1 : 0)
      : (incomeCategory !== "ALL" ? 1 : 0) +
        (incomeStatus !== "ALL" ? 1 : 0) +
        (incomeSort !== "date_desc" ? 1 : 0));

  const isFilteringActive = searchTerm.trim() !== "" || activeFilterCount > 0;

  const formatQty = (value: number) =>
    new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);

  const handleResetFilters = () => {
    setSearchTerm("");
    setDateFrom("");
    setDateTo("");
    if (activeSubTab === "expenses") {
      setExpenseCategory("ALL");
      setExpenseStatus("ALL");
      setExpenseSort("date_desc");
    } else {
      setIncomeCategory("ALL");
      setIncomeStatus("ALL");
      setIncomeSort("date_desc");
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Page Title */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2
            className="text-lg font-bold tracking-[-0.015em] leading-snug"
            style={{ color: "var(--text-primary)" }}
          >
            Transaksi
          </h2>
          <p
            className="text-xs font-normal num-tabular"
            style={{ color: "var(--text-secondary)" }}
          >
            {totalTransactionsCount} catatan ({expenses.length} keluar •{" "}
            {incomes.length} masuk)
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenReceiptImport}
            title="Upload & Scan Nota (OCR)"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold cursor-pointer border"
            style={{
              backgroundColor: "var(--amber-soft)",
              borderColor: "var(--amber-border)",
              color: "var(--amber-text)",
            }}
          >
            <ScanText className="w-3.5 h-3.5" />
            <span>Nota</span>
          </button>
          <button
            type="button"
            onClick={onOpenWhatsAppImport}
            title="Impor dari Chat WhatsApp"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold cursor-pointer border"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <MessageSquareText
              className="w-3.5 h-3.5"
              style={{ color: "var(--emerald-deep)" }}
            />
            <span>WA</span>
          </button>
        </div>
      </div>

      {/* Desktop 2-Column Workspace (Sticky Left Controls + Wide Right Ledger) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          {/* 2. Total Transaction Summary Card */}
          <section
        aria-label="Ringkasan Total Transaksi"
        className="dash-hero-emerald rounded-3xl p-4 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className="text-xs font-normal"
              style={{ color: "var(--hero-subtext)" }}
            >
              Saldo Kas Proyek (Masuk − Keluar)
            </p>
            <p
              className={`mt-0.5 text-2xl font-bold tracking-[-0.02em] num-tabular leading-tight ${
                metrics.availableCashBalance >= 0 ? "hero-fg" : ""
              }`}
              style={{
                color:
                  metrics.availableCashBalance >= 0
                    ? "var(--hero-text)"
                    : "#FFD786",
              }}
            >
              {formatRupiah(metrics.availableCashBalance)}
            </p>
          </div>

          {metrics.outstandingUnpaidTotal > 0 && (
            <button
              type="button"
              onClick={() => {
                onChangeSubTab("expenses");
                setExpenseStatus(expenseStatus === "Bon" ? "ALL" : "Bon");
              }}
              className="force-charcoal shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold num-tabular cursor-pointer"
              style={{
                backgroundColor: "#FFD786",
                color: "#18291B",
              }}
            >
              Bon {formatRupiah(metrics.outstandingUnpaidTotal)}
            </button>
          )}
        </div>

        <div
          className="pt-3 border-t grid grid-cols-2 gap-3"
          style={{ borderColor: "var(--hero-divider)" }}
        >
          <div className="min-w-0">
            <p
              className="text-xs font-normal"
              style={{ color: "var(--hero-subtext)" }}
            >
              Total Pengeluaran
            </p>
            <p
              className="hero-fg mt-0.5 text-sm sm:text-base font-semibold num-tabular truncate"
              style={{ color: "var(--hero-text)" }}
            >
              {formatRupiah(metrics.actualConstructionCost)}
            </p>
          </div>
          <div className="min-w-0 text-right">
            <p
              className="text-xs font-normal"
              style={{ color: "var(--hero-subtext)" }}
            >
              Total Pemasukan
            </p>
            <p
              className="hero-fg mt-0.5 text-sm sm:text-base font-semibold num-tabular truncate"
              style={{ color: "var(--hero-text)" }}
            >
              +{formatRupiah(metrics.totalIncome)}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Top Search Bar & Collapsible Filter/Date Controls */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--emerald-deep)" }}
            />
            <input
              type="search"
              enterKeyHint="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari uraian, kategori, toko, akun, pencatat..."
              aria-label="Cari transaksi"
              className="w-full rounded-xl pl-9 pr-8 py-2.5 text-xs sm:text-sm glass-input focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Hapus kata kunci"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-expanded={showFilters}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold cursor-pointer border"
            style={{
              backgroundColor:
                activeFilterCount > 0 || showFilters
                  ? "var(--bg-sage)"
                  : "var(--bg-surface)",
              borderColor:
                activeFilterCount > 0 || showFilters
                  ? "var(--emerald-deep)"
                  : "var(--border-strong)",
              color:
                activeFilterCount > 0 || showFilters
                  ? "var(--emerald-text)"
                  : "var(--text-primary)",
            }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="num-tabular font-bold">({activeFilterCount})</span>
            )}
          </button>
        </div>

        {/* Collapsible Filter Panel (Date Range + Category + Status + Sort) */}
        {showFilters && (
          <div className="dash-card rounded-2xl p-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="tx-date-from"
                  className="block text-[11px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Dari Tanggal
                </label>
                <input
                  id="tx-date-from"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 glass-input rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="tx-date-to"
                  className="block text-[11px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Sampai Tanggal
                </label>
                <input
                  id="tx-date-to"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 glass-input rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {activeSubTab === "expenses" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  aria-label="Filter kategori pengeluaran"
                  className="col-span-2 sm:col-span-1 text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                >
                  <option value="ALL">Semua Kategori</option>
                  {categories
                    .slice()
                    .sort((a, b) => a.localeCompare(b, "id-ID"))
                    .map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                </select>

                <select
                  value={expenseStatus}
                  onChange={(e) =>
                    setExpenseStatus(e.target.value as "ALL" | "Lunas" | "Bon")
                  }
                  aria-label="Filter status pengeluaran"
                  className="text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="Lunas">Lunas</option>
                  <option value="Bon">Bon / Tempo</option>
                </select>

                <select
                  value={expenseSort}
                  onChange={(e) =>
                    setExpenseSort(e.target.value as TransactionSortBy)
                  }
                  aria-label="Urutkan pengeluaran"
                  className="text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                >
                  <option value="date_desc">Tanggal Terbaru</option>
                  <option value="date_asc">Tanggal Terlama</option>
                  <option value="amount_desc">Nominal Terbesar</option>
                  <option value="amount_asc">Nominal Terkecil</option>
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <select
                  value={incomeCategory}
                  onChange={(e) => setIncomeCategory(e.target.value)}
                  aria-label="Filter kategori pemasukan"
                  className="col-span-2 sm:col-span-1 text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                >
                  <option value="ALL">Semua Kategori</option>
                  {incomeCategoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={incomeStatus}
                  onChange={(e) =>
                    setIncomeStatus(
                      e.target.value as "ALL" | "Diterima" | "Tertunda"
                    )
                  }
                  aria-label="Filter status pemasukan"
                  className="text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="Diterima">Diterima</option>
                  <option value="Tertunda">Tertunda</option>
                </select>

                <select
                  value={incomeSort}
                  onChange={(e) =>
                    setIncomeSort(e.target.value as TransactionSortBy)
                  }
                  aria-label="Urutkan pemasukan"
                  className="text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                >
                  <option value="date_desc">Tanggal Terbaru</option>
                  <option value="date_asc">Tanggal Terlama</option>
                  <option value="amount_desc">Nominal Terbesar</option>
                  <option value="amount_asc">Nominal Terkecil</option>
                </select>
              </div>
            )}

            {(hasDateFilter || activeFilterCount > 0) && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg cursor-pointer"
                  style={{ color: "var(--amber-text)" }}
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Filter
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Two Primary Tabs: Pengeluaran & Pemasukan */}
      <div
        className="dash-card p-1.5 rounded-2xl grid grid-cols-2 gap-1.5"
        role="tablist"
        aria-label="Jenis Transaksi"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === "expenses"}
          onClick={() => onChangeSubTab("expenses")}
          className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            activeSubTab === "expenses" ? "force-white" : ""
          }`}
          style={{
            backgroundColor:
              activeSubTab === "expenses" ? "var(--emerald-deep)" : "transparent",
            color:
              activeSubTab === "expenses" ? "#FFFFFF" : "var(--text-secondary)",
          }}
        >
          <ArrowUpRight className="w-4 h-4 shrink-0" />
          <span>Pengeluaran</span>
          <span
            className="text-[11px] px-1.5 py-0.5 rounded-full num-tabular"
            style={{
              backgroundColor:
                activeSubTab === "expenses"
                  ? "rgba(255,255,255,0.2)"
                  : "var(--bg-sage)",
              color:
                activeSubTab === "expenses" ? "#FFFFFF" : "var(--emerald-text)",
            }}
          >
            {expenses.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === "incomes"}
          onClick={() => onChangeSubTab("incomes")}
          className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            activeSubTab === "incomes" ? "force-white" : ""
          }`}
          style={{
            backgroundColor:
              activeSubTab === "incomes" ? "var(--emerald-deep)" : "transparent",
            color:
              activeSubTab === "incomes" ? "#FFFFFF" : "var(--text-secondary)",
          }}
        >
          <ArrowDownLeft className="w-4 h-4 shrink-0" />
          <span>Pemasukan</span>
          <span
            className="text-[11px] px-1.5 py-0.5 rounded-full num-tabular"
            style={{
              backgroundColor:
                activeSubTab === "incomes"
                  ? "rgba(255,255,255,0.2)"
                  : "var(--bg-sage)",
              color:
                activeSubTab === "incomes" ? "#FFFFFF" : "var(--emerald-text)",
            }}
          >
            {incomes.length}
          </span>
        </button>
      </div>
        </div>

        <div className="lg:col-span-8 space-y-3">
          {/* Slim Active Filter Result Summary (only when searching/filtering) */}
      {isFilteringActive && (
        <div
          className="dash-sage-panel rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="font-semibold num-tabular"
              style={{ color: "var(--text-primary)" }}
            >
              {activeSubTab === "expenses"
                ? `${filteredExpenses.length} pengeluaran`
                : `${filteredIncomes.length} pemasukan`}
            </span>
            <span style={{ color: "var(--text-muted)" }}>•</span>
            <span
              className="font-bold num-tabular"
              style={{ color: "var(--emerald-text)" }}
            >
              {activeSubTab === "expenses"
                ? formatRupiah(filteredExpenseTotal)
                : `+${formatRupiah(filteredIncomeTotal)}`}
            </span>
            {activeSubTab === "expenses" && filteredUnitTotals.length > 0 && (
              <span
                className="text-[11px] num-tabular"
                style={{ color: "var(--text-secondary)" }}
              >
                (
                {filteredUnitTotals
                  .slice(0, 3)
                  .map((u) => `${formatQty(u.qty)} ${u.unit}`)
                  .join(", ")}
                )
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs font-semibold cursor-pointer"
            style={{ color: "var(--amber-text)" }}
          >
            Reset
          </button>
        </div>
      )}

      {/* =====================================================================
          TAB A: PENGELUARAN — GROUPED PER DAY
         ===================================================================== */}
      {activeSubTab === "expenses" && (
        <div className="space-y-3">
          {expenseDayGroups.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center space-y-2.5">
              <p
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                {expenses.length === 0
                  ? "Belum ada pengeluaran tercatat"
                  : "Tidak ada pengeluaran yang cocok"}
              </p>
              <p
                className="text-xs font-normal"
                style={{ color: "var(--text-muted)" }}
              >
                {expenses.length === 0
                  ? "Mulai catat pembelian material, upah tukang, konsumsi, atau biaya proyek lainnya."
                  : "Ubah kata kunci pencarian atau filter untuk melihat transaksi lainnya."}
              </p>
              {expenses.length === 0 && (
                <button
                  type="button"
                  onClick={onAddExpense}
                  className="force-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--emerald-deep)",
                    color: "#FFFFFF",
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Catat Pengeluaran
                </button>
              )}
            </div>
          ) : (
            expenseDayGroups.map((group) => {
              const meta = formatDayGroupMeta(group.dateKey, todayKey);
              return (
                <section
                  key={group.dateKey}
                  aria-label={`Pengeluaran ${meta.fullLabel}`}
                  className="dash-card rounded-2xl overflow-hidden"
                >
                  {/* Daily Group Header */}
                  <div
                    className="px-3.5 sm:px-4 py-3 border-b flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: "var(--bg-sage)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <span
                          className="text-base font-bold num-tabular leading-none"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {meta.dayNumber}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="text-sm font-semibold leading-snug"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {meta.weekday}
                          </span>
                          {meta.relativeLabel && (
                            <span
                              className="force-white text-[10px] font-semibold px-2 py-0.5 rounded-full leading-none"
                              style={{
                                backgroundColor: "var(--emerald-deep)",
                                color: "#FFFFFF",
                              }}
                            >
                              {meta.relativeLabel}
                            </span>
                          )}
                        </div>
                        <p
                          className="text-[11px] font-normal leading-snug"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {meta.monthYear}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className="text-sm sm:text-base font-bold num-tabular leading-snug"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {formatRupiah(group.totalAmount)}
                      </p>
                      <p
                        className="text-[11px] font-medium num-tabular leading-snug"
                        style={{
                          color:
                            group.unpaidAmount > 0
                              ? "var(--amber-text)"
                              : "var(--text-secondary)",
                        }}
                      >
                        {group.items.length} transaksi
                        {group.unpaidAmount > 0
                          ? ` • Bon ${formatRupiah(group.unpaidAmount)}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  {/* Daily Expense Items */}
                  <ul
                    className="divide-y"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {group.items.map((exp) => {
                      const isBon = exp.paymentStatus === "Bon / Tempo";
                      const isTransfer = isInternalTransferExpense(exp);
                      return (
                        <li
                          key={exp.id}
                          className="p-3.5 sm:p-4 space-y-2"
                          style={{ borderColor: "var(--border-subtle)" }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <CategoryPill category={exp.category} />
                                {isTransfer && (
                                  <span
                                    className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                                    style={{
                                      backgroundColor: "var(--bg-subtle)",
                                      color: "var(--text-secondary)",
                                    }}
                                  >
                                    Transfer Internal
                                  </span>
                                )}
                              </div>

                              <p
                                className="text-sm font-semibold leading-snug break-words"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {exp.itemName || "Pengeluaran"}
                              </p>

                              <p
                                className="text-xs font-normal num-tabular"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                {exp.qty} {exp.unit || "pcs"} ×{" "}
                                {formatRupiah(Number(exp.unitPrice) || 0)}
                                {exp.vendor ? ` • ${exp.vendor}` : ""}
                              </p>

                              {exp.notes && (
                                <p
                                  className="text-xs font-normal italic"
                                  style={{ color: "var(--text-muted)" }}
                                >
                                  {exp.notes}
                                </p>
                              )}
                            </div>

                            <div className="shrink-0 text-right space-y-1">
                              <p
                                className="text-sm font-semibold num-tabular"
                                style={{
                                  color: isBon
                                    ? "var(--amber-text)"
                                    : "var(--text-primary)",
                                }}
                              >
                                {formatRupiah(Number(exp.totalPrice) || 0)}
                              </p>

                              <button
                                type="button"
                                onClick={() => onTogglePaymentStatus(exp)}
                                title={
                                  isAdmin
                                    ? "Klik untuk ubah status Lunas / Bon"
                                    : "Login Admin untuk ubah status"
                                }
                                className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer"
                                style={{
                                  backgroundColor: isBon
                                    ? "var(--amber-soft)"
                                    : "var(--emerald-soft)",
                                  color: isBon
                                    ? "var(--amber-text)"
                                    : "var(--emerald-text)",
                                  border: isBon
                                    ? "1px solid var(--amber-border)"
                                    : "1px solid transparent",
                                }}
                              >
                                {isBon ? "Bon / Tempo" : "Lunas"}
                              </button>
                            </div>
                          </div>

                          {/* Account, Creator & Row Actions */}
                          <div
                            className="pt-2 border-t flex items-center justify-between gap-2 flex-wrap"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <div
                              className="flex items-center gap-3 text-[11px] font-normal flex-wrap"
                              style={{ color: "var(--text-muted)" }}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Wallet className="w-3 h-3" />
                                {exp.account || DEFAULT_ACCOUNT}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <User className="w-3 h-3" />
                                {exp.createdBy || DEFAULT_CREATOR}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              {exp.receiptUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveReceiptImage(exp.receiptUrl!)
                                  }
                                  aria-label={`Lihat foto nota ${exp.itemName}`}
                                  title="Lihat Foto Nota"
                                  className="p-1.5 rounded-lg cursor-pointer"
                                  style={{ color: "var(--text-secondary)" }}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedKuitansiItem(exp)}
                                aria-label={`Cetak kuitansi ${exp.itemName}`}
                                title="Cetak / Download Kuitansi"
                                className="p-1.5 rounded-lg cursor-pointer"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              {onDuplicateExpense && (
                                <button
                                  type="button"
                                  onClick={() => onDuplicateExpense(exp)}
                                  disabled={isLoading}
                                  aria-label={`Duplikat transaksi ${exp.itemName}`}
                                  title="Duplikat Transaksi"
                                  className="p-1.5 rounded-lg cursor-pointer disabled:opacity-50"
                                  style={{ color: "var(--text-secondary)" }}
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onEditExpense(exp)}
                                aria-label={`Edit transaksi ${exp.itemName}`}
                                title={isAdmin ? "Edit Transaksi" : "Login Admin untuk Edit"}
                                className={`p-1.5 rounded-lg cursor-pointer ${
                                  !isAdmin ? "opacity-55" : ""
                                }`}
                                style={{ color: "var(--emerald-deep)" }}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isAdmin) {
                                    onRequestLogin?.(
                                      "Login Admin diperlukan untuk menghapus transaksi."
                                    );
                                    return;
                                  }
                                  if (
                                    window.confirm(
                                      `Hapus pengeluaran "${exp.itemName}" (${formatRupiah(
                                        Number(exp.totalPrice) || 0
                                      )})?`
                                    )
                                  ) {
                                    onDeleteExpense(exp.id);
                                  }
                                }}
                                disabled={isLoading}
                                aria-label={`Hapus transaksi ${exp.itemName}`}
                                title={isAdmin ? "Hapus Transaksi" : "Login Admin untuk Hapus"}
                                className={`p-1.5 rounded-lg cursor-pointer disabled:opacity-50 ${
                                  !isAdmin ? "opacity-55" : ""
                                }`}
                                style={{ color: "var(--danger-text)" }}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })
          )}
        </div>
      )}

      {/* =====================================================================
          TAB B: PEMASUKAN — GROUPED PER DAY
         ===================================================================== */}
      {activeSubTab === "incomes" && (
        <div className="space-y-3">
          {!isAdmin ? (
            <div className="dash-card rounded-2xl p-6 text-center space-y-3">
              <div
                className="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center"
                style={{
                  backgroundColor: "var(--amber-soft)",
                  color: "var(--amber-text)",
                }}
              >
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p
                  className="text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Akses Pemasukan Khusus Admin
                </p>
                <p
                  className="text-xs font-normal max-w-sm mx-auto"
                  style={{ color: "var(--text-muted)" }}
                >
                  Riwayat dan input Uang Masuk dilindungi. Silakan login dengan akun Admin untuk melihat atau mencatat pemasukan.
                </p>
              </div>
              {onRequestLogin && (
                <button
                  type="button"
                  onClick={() =>
                    onRequestLogin("Login Admin diperlukan untuk melihat & mencatat Uang Masuk.")
                  }
                  className="force-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--emerald-deep)",
                    color: "#FFFFFF",
                  }}
                >
                  <Lock className="w-3.5 h-3.5" />
                  Masuk Admin
                </button>
              )}
            </div>
          ) : incomeDayGroups.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center space-y-2.5">
              <p
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                {incomes.length === 0
                  ? "Belum ada pemasukan tercatat"
                  : "Tidak ada pemasukan yang cocok"}
              </p>
              <p
                className="text-xs font-normal"
                style={{ color: "var(--text-muted)" }}
              >
                {incomes.length === 0
                  ? "Catat dana dari suami, dana dari istri, modal tambahan, atau pengembalian dana."
                  : "Ubah kata kunci pencarian atau filter untuk melihat catatan pemasukan lainnya."}
              </p>
              {incomes.length === 0 && (
                <button
                  type="button"
                  onClick={() => onOpenIncomeModal(null)}
                  className="force-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--emerald-deep)",
                    color: "#FFFFFF",
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Catat Pemasukan
                </button>
              )}
            </div>
          ) : (
            incomeDayGroups.map((group) => {
              const meta = formatDayGroupMeta(group.dateKey, todayKey);
              return (
                <section
                  key={group.dateKey}
                  aria-label={`Pemasukan ${meta.fullLabel}`}
                  className="dash-card rounded-2xl overflow-hidden"
                >
                  {/* Daily Group Header */}
                  <div
                    className="px-3.5 sm:px-4 py-3 border-b flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: "var(--bg-sage)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <span
                          className="text-base font-bold num-tabular leading-none"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {meta.dayNumber}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="text-sm font-semibold leading-snug"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {meta.weekday}
                          </span>
                          {meta.relativeLabel && (
                            <span
                              className="force-white text-[10px] font-semibold px-2 py-0.5 rounded-full leading-none"
                              style={{
                                backgroundColor: "var(--emerald-deep)",
                                color: "#FFFFFF",
                              }}
                            >
                              {meta.relativeLabel}
                            </span>
                          )}
                        </div>
                        <p
                          className="text-[11px] font-normal leading-snug"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {meta.monthYear}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className="text-sm sm:text-base font-bold num-tabular leading-snug"
                        style={{ color: "var(--emerald-deep)" }}
                      >
                        +{formatRupiah(group.totalAmount)}
                      </p>
                      <p
                        className="text-[11px] font-medium num-tabular leading-snug"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {group.items.length} transaksi
                      </p>
                    </div>
                  </div>

                  {/* Daily Income Items */}
                  <ul
                    className="divide-y"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {group.items.map((inc) => {
                      const categoryLabel =
                        inc.category || inferIncomeCategory(inc.description);
                      const statusLabel = inc.paymentStatus || "Diterima";
                      const isPending = statusLabel === "Tertunda";
                      const isTransfer = isInternalTransferIncome(inc);

                      return (
                        <li
                          key={inc.id}
                          className="p-3.5 sm:p-4 space-y-2"
                          style={{ borderColor: "var(--border-subtle)" }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <CategoryPill category={categoryLabel} />
                                {isTransfer && (
                                  <span
                                    className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                                    style={{
                                      backgroundColor: "var(--bg-subtle)",
                                      color: "var(--text-secondary)",
                                    }}
                                  >
                                    Transfer Internal
                                  </span>
                                )}
                              </div>

                              <p
                                className="text-sm font-semibold leading-snug break-words"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {inc.description || "Dana Masuk"}
                              </p>

                              {inc.notes && (
                                <p
                                  className="text-xs font-normal italic"
                                  style={{ color: "var(--text-muted)" }}
                                >
                                  {inc.notes}
                                </p>
                              )}
                            </div>

                            <div className="shrink-0 text-right space-y-1">
                              <p
                                className="text-sm font-semibold num-tabular"
                                style={{ color: "var(--emerald-deep)" }}
                              >
                                +{formatRupiah(Number(inc.amount) || 0)}
                              </p>

                              <span
                                className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                                style={{
                                  backgroundColor: isPending
                                    ? "var(--amber-soft)"
                                    : "var(--emerald-soft)",
                                  color: isPending
                                    ? "var(--amber-text)"
                                    : "var(--emerald-text)",
                                  border: isPending
                                    ? "1px solid var(--amber-border)"
                                    : "1px solid transparent",
                                }}
                              >
                                {statusLabel}
                              </span>
                            </div>
                          </div>

                          {/* Account, Creator & Row Actions */}
                          <div
                            className="pt-2 border-t flex items-center justify-between gap-2 flex-wrap"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <div
                              className="flex items-center gap-3 text-[11px] font-normal flex-wrap"
                              style={{ color: "var(--text-muted)" }}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Wallet className="w-3 h-3" />
                                {inc.account || DEFAULT_ACCOUNT}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <User className="w-3 h-3" />
                                {inc.createdBy || DEFAULT_CREATOR}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onOpenIncomeModal(inc)}
                                aria-label={`Edit pemasukan ${inc.description}`}
                                title="Edit Pemasukan"
                                className="p-1.5 rounded-lg cursor-pointer"
                                style={{ color: "var(--emerald-deep)" }}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Hapus catatan pemasukan "${inc.description}" (${formatRupiah(
                                        Number(inc.amount) || 0
                                      )})?`
                                    )
                                  ) {
                                    onDeleteIncome(inc.id);
                                  }
                                }}
                                disabled={isLoading}
                                aria-label={`Hapus pemasukan ${inc.description}`}
                                title="Hapus Pemasukan"
                                className="p-1.5 rounded-lg cursor-pointer disabled:opacity-50"
                                style={{ color: "var(--danger-text)" }}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })
          )}
        </div>
      )}
        </div>
      </div>

      {/* Receipt Image Preview Modal */}
      {activeReceiptImage && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Foto Nota"
          onClick={() => setActiveReceiptImage(null)}
        >
          <div
            className="dash-card rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-4 py-3 border-b flex items-center justify-between"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <span
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Bukti Nota / Kwitansi
              </span>
              <button
                type="button"
                onClick={() => setActiveReceiptImage(null)}
                aria-label="Tutup pratinjau nota"
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 max-h-[75dvh] overflow-y-auto bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeReceiptImage}
                alt="Bukti Nota Transaksi"
                className="w-full h-auto rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Kuitansi Print / PNG Modal */}
      {selectedKuitansiItem && (
        <ReceiptModal
          key={selectedKuitansiItem.id}
          item={selectedKuitansiItem}
          onClose={() => setSelectedKuitansiItem(null)}
        />
      )}
    </div>
  );
};
