"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  X,
  SlidersHorizontal,
  Check,
  ArrowUpRight,
  RotateCcw,
} from "lucide-react";
import { ExpenseItem, IncomeItem } from "@/types/expense";
import {
  TransactionSearchFilters,
  TransactionSearchType,
  TransactionSortBy,
  TransactionStatusFilter,
  buildSearchSuggestions,
  searchTransactions,
} from "@/lib/transactionSearch";
import { formatDateDMonthY, formatRupiah } from "@/lib/utils";

interface TransactionSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: ExpenseItem[];
  incomes: IncomeItem[];
  categories: string[];
  onSelectExpense: (item: ExpenseItem) => void;
  onSelectIncome: () => void;
  onMarkPaid: (item: ExpenseItem) => void;
  onOpenInTransactions: (filters: {
    query: string;
    status: TransactionStatusFilter;
    category: string;
    dateFrom: string;
    dateTo: string;
  }) => void;
}

const DEFAULT_FILTERS: TransactionSearchFilters = {
  query: "",
  type: "ALL",
  status: "ALL",
  category: "ALL",
  dateFrom: "",
  dateTo: "",
  sortBy: "date_desc",
};

export const TransactionSearchModal: React.FC<TransactionSearchModalProps> = ({
  isOpen,
  onClose,
  expenses,
  incomes,
  categories,
  onSelectExpense,
  onSelectIncome,
  onMarkPaid,
  onOpenInTransactions,
}) => {
  const [filters, setFilters] = useState<TransactionSearchFilters>(DEFAULT_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const {
    results,
    totalExpenseAmount,
    totalIncomeAmount,
    unpaidAmount,
    unitSummaries,
  } = useMemo(
    () => searchTransactions(expenses, incomes, filters),
    [expenses, incomes, filters]
  );

  const suggestions = useMemo(() => buildSearchSuggestions(expenses), [expenses]);
  const hasUnpaid = useMemo(
    () => expenses.some((e) => e.paymentStatus === "Bon / Tempo"),
    [expenses]
  );

  if (!isOpen) return null;

  const activeAdvancedCount =
    (filters.status !== "ALL" ? 1 : 0) +
    (filters.category !== "ALL" ? 1 : 0) +
    (filters.dateFrom ? 1 : 0) +
    (filters.dateTo ? 1 : 0) +
    (filters.sortBy !== "date_desc" ? 1 : 0);

  const hasAnyFilter =
    filters.query.trim() !== "" ||
    filters.type !== "ALL" ||
    activeAdvancedCount > 0;

  const formatQty = (value: number) =>
    new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    inputRef.current?.focus();
  };

  const typeOptions: { id: TransactionSearchType; label: string }[] = [
    { id: "ALL", label: "Semua" },
    { id: "EXPENSE", label: "Pengeluaran" },
    { id: "INCOME", label: "Pemasukan" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cari Transaksi"
      onClick={onClose}
    >
      <div
        className="dash-card w-full sm:max-w-xl h-[90dvh] sm:h-auto sm:max-h-[86dvh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search Bar */}
        <div
          className="px-4 pt-3.5 pb-3 border-b space-y-2.5 shrink-0"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="sm:hidden flex justify-center -mt-1 pb-0.5">
            <div
              className="w-10 h-1 rounded-full"
              style={{ backgroundColor: "var(--border-strong)" }}
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                value={filters.query}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, query: e.target.value }))
                }
                placeholder="Cari barang, toko, kategori, tanggal, nominal..."
                aria-label="Kata kunci pencarian transaksi"
                className="w-full rounded-xl pl-9 pr-9 py-2.5 text-sm glass-input focus:outline-none"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, query: "" }));
                    inputRef.current?.focus();
                  }}
                  aria-label="Hapus kata kunci"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pencarian transaksi"
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: "var(--bg-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Type Pills & Filter Toggle */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 min-w-0">
              {typeOptions.map((opt) => {
                const isActive = filters.type === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        type: opt.id,
                        ...(opt.id === "INCOME"
                          ? { status: "ALL", category: "ALL" }
                          : {}),
                      }))
                    }
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive ? "force-white" : ""
                    }`}
                    style={{
                      backgroundColor: isActive
                        ? "var(--emerald-deep)"
                        : "var(--bg-subtle)",
                      color: isActive
                        ? "#FFFFFF"
                        : "var(--text-secondary)",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor:
                  showAdvanced || activeAdvancedCount > 0
                    ? "var(--orange-soft)"
                    : "var(--bg-subtle)",
                color:
                  showAdvanced || activeAdvancedCount > 0
                    ? "var(--orange-text)"
                    : "var(--text-secondary)",
              }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter</span>
              {activeAdvancedCount > 0 && (
                <span className="font-bold">({activeAdvancedCount})</span>
              )}
            </button>
          </div>

          {/* Collapsible Advanced Filters */}
          {showAdvanced && (
            <div
              className="rounded-2xl p-3 space-y-2.5 border"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="grid grid-cols-2 gap-2">
                {filters.type !== "INCOME" && (
                  <div>
                    <label
                      htmlFor="search-status-filter"
                      className="block text-[11px] font-medium mb-1"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Status Pembayaran
                    </label>
                    <select
                      id="search-status-filter"
                      value={filters.status}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          status: e.target.value as TransactionStatusFilter,
                        }))
                      }
                      className="w-full text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                    >
                      <option value="ALL">Semua Status</option>
                      <option value="Lunas">Lunas</option>
                      <option value="Bon">Bon / Tempo</option>
                    </select>
                  </div>
                )}

                <div className={filters.type === "INCOME" ? "col-span-2" : ""}>
                  <label
                    htmlFor="search-sort-filter"
                    className="block text-[11px] font-medium mb-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Urutkan
                  </label>
                  <select
                    id="search-sort-filter"
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        sortBy: e.target.value as TransactionSortBy,
                      }))
                    }
                    className="w-full text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                  >
                    <option value="date_desc">Tanggal Terbaru</option>
                    <option value="date_asc">Tanggal Terlama</option>
                    <option value="amount_desc">Nominal Terbesar</option>
                    <option value="amount_asc">Nominal Terkecil</option>
                  </select>
                </div>
              </div>

              {filters.type !== "INCOME" && (
                <div>
                  <label
                    htmlFor="search-category-filter"
                    className="block text-[11px] font-medium mb-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Kategori
                  </label>
                  <select
                    id="search-category-filter"
                    value={filters.category}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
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
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="search-date-from"
                    className="block text-[11px] font-medium mb-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Dari Tanggal
                  </label>
                  <input
                    id="search-date-from"
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
                    }
                    className="w-full text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="search-date-to"
                    className="block text-[11px] font-medium mb-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Sampai Tanggal
                  </label>
                  <input
                    id="search-date-to"
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, dateTo: e.target.value }))
                    }
                    className="w-full text-xs rounded-xl px-2.5 py-2 glass-input focus:outline-none"
                  />
                </div>
              </div>

              {hasAnyFilter && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg cursor-pointer"
                    style={{ color: "var(--orange-text)" }}
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Filter
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Dynamic Quick Suggestions (shown when query is empty) */}
        {!hasAnyFilter && (suggestions.length > 0 || hasUnpaid) && (
          <div
            className="px-4 py-2.5 border-b flex items-center gap-1.5 flex-wrap shrink-0"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <span
              className="text-[11px] font-medium mr-1"
              style={{ color: "var(--text-muted)" }}
            >
              Cepat:
            </span>
            {hasUnpaid && (
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    type: "EXPENSE",
                    status: "Bon",
                  }))
                }
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: "var(--orange-soft)",
                  color: "var(--orange-text)",
                }}
              >
                Bon / Tempo
              </button>
            )}
            {suggestions.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, query: chip }))
                }
                className="px-2.5 py-1 rounded-full text-[11px] font-medium truncate max-w-[160px] cursor-pointer border"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Live Search Summary Strip */}
        <div
          className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span
              className="font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              {results.length} transaksi ditemukan
            </span>
            {unitSummaries.length > 0 && hasAnyFilter && (
              <span
                className="text-[11px] num-tabular"
                style={{ color: "var(--text-muted)" }}
              >
                •{" "}
                {unitSummaries
                  .slice(0, 3)
                  .map((u) => `${formatQty(u.qty)} ${u.unit}`)
                  .join(", ")}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs num-tabular">
            {totalExpenseAmount > 0 && (
              <span className="font-bold" style={{ color: "var(--text-primary)" }}>
                {formatRupiah(totalExpenseAmount)}
              </span>
            )}
            {totalIncomeAmount > 0 && (
              <span className="font-bold" style={{ color: "var(--mint-text)" }}>
                +{formatRupiah(totalIncomeAmount)}
              </span>
            )}
            {unpaidAmount > 0 && hasAnyFilter && (
              <span
                className="text-[11px] font-semibold"
                style={{ color: "var(--orange-text)" }}
              >
                (Bon {formatRupiah(unpaidAmount)})
              </span>
            )}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto">
          {results.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Transaksi tidak ditemukan
              </p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Coba kata kunci lain (nama barang, toko, kategori, bulan, atau nominal)
                atau ubah filter.
              </p>
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--mint-soft)",
                    color: "var(--mint-text)",
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Pencarian
                </button>
              )}
            </div>
          ) : (
            <ul
              className="divide-y"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              {results.map((hit) => {
                const isIncome = hit.kind === "income";
                const isBon = !isIncome && hit.paymentStatus === "Bon / Tempo";
                return (
                  <li
                    key={`${hit.kind}-${hit.id}`}
                    className="px-4 py-3 flex items-center justify-between gap-2.5"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        if (isIncome) {
                          onSelectIncome();
                        } else if (hit.expense) {
                          onSelectExpense(hit.expense);
                        }
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer active:opacity-75"
                    >
                      <p
                        className="text-[13px] font-semibold truncate"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {hit.title}
                      </p>
                      <div
                        className="mt-0.5 text-[11px] flex items-center gap-1 min-w-0"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <span className="truncate">{hit.subtitle}</span>
                        <span aria-hidden="true" className="shrink-0">
                          •
                        </span>
                        <span className="shrink-0 num-tabular">
                          {formatDateDMonthY(hit.date)}
                        </span>
                      </div>
                      {!isIncome && hit.expense && hit.expense.qty > 0 && (
                        <p
                          className="mt-0.5 text-[10px] num-tabular"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {formatQty(hit.expense.qty)} {hit.expense.unit || "pcs"} ×{" "}
                          {formatRupiah(Number(hit.expense.unitPrice) || 0)}
                        </p>
                      )}
                    </button>

                    <div className="shrink-0 flex items-center gap-2">
                      <div className="text-right">
                        <p
                          className="text-[13px] font-semibold num-tabular"
                          style={{
                            color: isIncome
                              ? "var(--mint-text)"
                              : "var(--text-primary)",
                          }}
                        >
                          {isIncome ? "+" : ""}
                          {formatRupiah(hit.amount)}
                        </p>
                        <span
                          className="mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: isBon
                              ? "var(--orange-soft)"
                              : "var(--mint-soft)",
                            color: isBon
                              ? "var(--orange-text)"
                              : "var(--mint-text)",
                          }}
                        >
                          {isIncome ? "Masuk" : isBon ? "Bon" : "Lunas"}
                        </span>
                      </div>

                      {isBon && hit.expense && (
                        <button
                          type="button"
                          onClick={() => onMarkPaid(hit.expense!)}
                          title="Tandai lunas"
                          aria-label={`Tandai ${hit.title} lunas`}
                          className="p-2 rounded-xl cursor-pointer"
                          style={{
                            backgroundColor: "var(--mint-soft)",
                            color: "var(--mint-text)",
                          }}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Action */}
        {filters.type !== "INCOME" && (
          <div
            className="px-4 py-3 border-t flex items-center justify-between gap-2 shrink-0"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Tap item untuk melihat atau mengedit
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInTransactions({
                  query: filters.query,
                  status: filters.status,
                  category: filters.category,
                  dateFrom: filters.dateFrom,
                  dateTo: filters.dateTo,
                });
              }}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: "var(--mint-soft)",
                color: "var(--mint-text)",
              }}
            >
              <span>Buka di Transaksi</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
