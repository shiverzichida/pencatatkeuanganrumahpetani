"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  formatRupiah,
  formatDateIndo,
  getDateKey,
  formatDayGroupMeta,
  getTodayDateInput,
} from "@/lib/utils";
import {
  Search,
  Trash2,
  Edit3,
  ExternalLink,
  Calendar,
  Store,
  Tag,
  Clock,
  CheckCircle,
  Printer,
  ArrowUpDown,
  Package,
  X,
  Copy,
} from "lucide-react";
import { ExpenseItem } from "@/types/expense";
import { ReceiptModal } from "./ReceiptModal";
import { isWithinDateRange, matchesExpenseQuery } from "@/lib/transactionSearch";

interface ExpenseListProps {
  expenses: ExpenseItem[];
  onDeleteExpense: (id: string) => Promise<void>;
  onEditExpense: (expense: ExpenseItem) => void;
  onDuplicateExpense?: (expense: ExpenseItem) => Promise<void> | void;
  onTogglePaymentStatus?: (expense: ExpenseItem) => void;
  isLoading: boolean;
  categories: string[];
  externalStatusFilter?: "ALL" | "Lunas" | "Bon";
  externalSearchTerm?: string;
  externalCategoryFilter?: string;
  externalDateFrom?: string;
  externalDateTo?: string;
  filterTrigger?: number;
}

interface DailyExpenseGroup {
  dateKey: string;
  items: ExpenseItem[];
  totalSpent: number;
  unpaidTotal: number;
}

export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  onDeleteExpense,
  onEditExpense,
  onDuplicateExpense,
  onTogglePaymentStatus,
  isLoading,
  categories,
  externalStatusFilter,
  externalSearchTerm,
  externalCategoryFilter,
  externalDateFrom,
  externalDateTo,
  filterTrigger,
}) => {
  const [searchTerm, setSearchTerm] = useState(externalSearchTerm || "");
  const [selectedCategory, setSelectedCategory] = useState(
    externalCategoryFilter || "ALL"
  );
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | "Lunas" | "Bon">(
    externalStatusFilter || "ALL"
  );
  const [dateFrom, setDateFrom] = useState(externalDateFrom || "");
  const [dateTo, setDateTo] = useState(externalDateTo || "");
  const [showDateFilter, setShowDateFilter] = useState(
    Boolean(externalDateFrom || externalDateTo)
  );
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc"); // Default: Tanggal Terbaru ke Terlama
  const [activeReceiptModal, setActiveReceiptModal] = useState<string | null>(null);
  const [selectedKuitansiItem, setSelectedKuitansiItem] = useState<ExpenseItem | null>(null);
  const [todayKey, setTodayKey] = useState<string>("");

  useEffect(() => {
    if (!filterTrigger) return;
    const timer = window.setTimeout(() => {
      if (externalStatusFilter !== undefined) setSelectedStatus(externalStatusFilter);
      if (externalSearchTerm !== undefined) setSearchTerm(externalSearchTerm);
      if (externalCategoryFilter !== undefined) setSelectedCategory(externalCategoryFilter);
      if (externalDateFrom !== undefined) setDateFrom(externalDateFrom);
      if (externalDateTo !== undefined) setDateTo(externalDateTo);
      if (externalDateFrom || externalDateTo) setShowDateFilter(true);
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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTodayKey(getTodayDateInput());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Summary Bon / Tempo
  const totalUnpaid = expenses
    .filter((e) => e.paymentStatus === "Bon / Tempo")
    .reduce((sum, e) => sum + (Number(e.totalPrice) || 0), 0);

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const isFiltered =
    normalizedQuery !== "" ||
    selectedCategory !== "ALL" ||
    selectedStatus !== "ALL" ||
    dateFrom !== "" ||
    dateTo !== "";

  const filteredExpenses = expenses.filter((item) => {
    const matchSearch = matchesExpenseQuery(item, searchTerm);
    const matchCategory = selectedCategory === "ALL" || item.category === selectedCategory;
    const matchStatus =
      selectedStatus === "ALL" ||
      (selectedStatus === "Bon" && item.paymentStatus === "Bon / Tempo") ||
      (selectedStatus === "Lunas" && (item.paymentStatus === "Lunas" || !item.paymentStatus));
    const matchDate = isWithinDateRange(getDateKey(item.date), dateFrom, dateTo);
    return matchSearch && matchCategory && matchStatus && matchDate;
  });

  // Sort by normalized YYYY-MM-DD key (keeping "unknown" at the bottom)
  const sortedExpenses = useMemo(() => {
    return [...filteredExpenses].sort((a, b) => {
      const keyA = getDateKey(a.date);
      const keyB = getDateKey(b.date);
      if (keyA === "unknown" && keyB !== "unknown") return 1;
      if (keyB === "unknown" && keyA !== "unknown") return -1;
      if (keyA !== keyB) {
        return sortOrder === "desc" ? keyB.localeCompare(keyA) : keyA.localeCompare(keyB);
      }
      return sortOrder === "desc"
        ? (b.id || "").localeCompare(a.id || "")
        : (a.id || "").localeCompare(b.id || "");
    });
  }, [filteredExpenses, sortOrder]);

  // Group sorted expenses into daily buckets (Money Lover style)
  const dailyGroups = useMemo<DailyExpenseGroup[]>(() => {
    const map = new Map<string, DailyExpenseGroup>();
    for (const item of sortedExpenses) {
      const dateKey = getDateKey(item.date);
      let group = map.get(dateKey);
      if (!group) {
        group = {
          dateKey,
          items: [],
          totalSpent: 0,
          unpaidTotal: 0,
        };
        map.set(dateKey, group);
      }
      const price = Number(item.totalPrice) || 0;
      group.items.push(item);
      group.totalSpent += price;
      if (item.paymentStatus === "Bon / Tempo") {
        group.unpaidTotal += price;
      }
    }
    return Array.from(map.values());
  }, [sortedExpenses]);

  const filteredTotalSpent = sortedExpenses.reduce(
    (sum, item) => sum + (Number(item.totalPrice) || 0),
    0
  );

  const filteredUnitTotals = Object.values(
    sortedExpenses.reduce<Record<string, { unit: string; qty: number }>>((acc, item) => {
      const qty = Number(item.qty) || 0;
      if (qty <= 0) return acc;
      const rawUnit = (item.unit || "pcs").trim() || "pcs";
      const key = rawUnit.toLowerCase();
      if (!acc[key]) {
        acc[key] = { unit: key, qty: 0 };
      }
      acc[key].qty += qty;
      return acc;
    }, {})
  ).sort((a, b) => b.qty - a.qty);

  const formatQty = (value: number) =>
    new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);

  return (
    <div className="space-y-3">
      {/* Alert Banner Utang Toko / Bon (Fitur #3) */}
      {totalUnpaid > 0 && (
        <div className="glass-panel rounded-2xl p-3 sm:p-4 border border-amber-500/30 bg-amber-500/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">Total Tagihan Belum Lunas (Bon/Tempo)</p>
              <h4 className="text-sm sm:text-base font-bold num-tabular text-white">{formatRupiah(totalUnpaid)}</h4>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedStatus(selectedStatus === "Bon" ? "ALL" : "Bon")}
            className="text-[11px] px-3 py-2 min-h-11 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 rounded-xl font-bold transition-all cursor-pointer"
          >
            {selectedStatus === "Bon" ? "Lihat Semua" : "Filter Bon Saja"}
          </button>
        </div>
      )}

      {/* Search & Filter Card */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-white/10 shadow-xl">
        {/* Search & Filter Header */}
        <div className="p-3.5 sm:p-4 border-b border-white/5 bg-slate-900/50 flex flex-col sm:flex-row gap-2.5 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              enterKeyHint="search"
              placeholder="Cari barang, toko, kategori, tanggal, nominal..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-9 pr-8 py-2.5 glass-input rounded-xl focus:outline-none placeholder:text-slate-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Hapus pencarian"
                title="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap sm:flex-nowrap">
            {/* Sort Order Toggle */}
            <button
              type="button"
              onClick={() => setSortOrder(sortOrder === "desc" ? "asc" : "desc")}
              className="text-xs py-2 px-2.5 min-h-10 glass-input rounded-xl focus:outline-none flex items-center gap-1.5 text-slate-200 hover:text-white transition-all cursor-pointer bg-slate-900 border border-slate-700 hover:border-emerald-500/50"
              title={sortOrder === "desc" ? "Urutan: Tanggal Terbaru ke Terlama (Klik untuk balik)" : "Urutan: Tanggal Terlama ke Terbaru (Klik untuk balik)"}
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-semibold">{sortOrder === "desc" ? "Terbaru" : "Terlama"}</span>
            </button>

            {/* Date Range Toggle */}
            <button
              type="button"
              onClick={() => setShowDateFilter((prev) => !prev)}
              className={`text-xs py-2 px-2.5 min-h-10 glass-input rounded-xl focus:outline-none flex items-center gap-1.5 transition-all cursor-pointer border ${
                dateFrom || dateTo
                  ? "border-emerald-500/50 text-emerald-400"
                  : "border-slate-700 text-slate-200"
              }`}
              title="Filter berdasarkan rentang tanggal"
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-semibold">Tanggal</span>
            </button>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as "ALL" | "Lunas" | "Bon")}
              aria-label="Filter status pembayaran"
              className="text-xs py-2 px-2.5 min-h-10 glass-input rounded-xl focus:outline-none bg-slate-900 text-white"
            >
              <option value="ALL" className="bg-slate-900">Semua Status</option>
              <option value="Lunas" className="bg-slate-900">Sudah Lunas</option>
              <option value="Bon" className="bg-slate-900">Bon / Tempo</option>
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter kategori pos biaya"
              className="text-xs py-2 px-3 min-h-10 glass-input rounded-xl focus:outline-none w-full sm:w-auto bg-slate-900 text-white"
            >
              <option value="ALL" className="bg-slate-900">Semua Kategori ({expenses.length})</option>
              {categories.slice().sort((a, b) => a.localeCompare(b, "id-ID")).map((c) => (
                <option key={c} value={c} className="bg-slate-900 text-white">
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Collapsible Date Range Filter Bar */}
        {showDateFilter && (
          <div className="px-3.5 sm:px-4 py-2.5 border-b border-white/5 bg-slate-900/50 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 flex-1 min-w-[130px]">
              <label htmlFor="list-date-from" className="text-[11px] text-slate-400 shrink-0">
                Dari
              </label>
              <input
                id="list-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full text-xs px-2.5 py-1.5 glass-input rounded-xl focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 flex-1 min-w-[130px]">
              <label htmlFor="list-date-to" className="text-[11px] text-slate-400 shrink-0">
                Sampai
              </label>
              <input
                id="list-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full text-xs px-2.5 py-1.5 glass-input rounded-xl focus:outline-none"
              />
            </div>
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
                className="text-xs font-semibold text-amber-400 px-2 py-1.5 rounded-lg cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        )}

        {/* Summary Bar saat Search / Filter aktif */}
        {isFiltered && sortedExpenses.length > 0 && (
          <div className="px-3.5 sm:px-4 py-2.5 bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                {normalizedQuery ? (
                  <>
                    Hasil <span className="text-white font-bold">&ldquo;{searchTerm.trim()}&rdquo;</span>
                  </>
                ) : (
                  "Ringkasan Filter"
                )}
                <span className="text-slate-400 font-normal">({sortedExpenses.length} transaksi)</span>
              </span>

              {filteredUnitTotals.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-400">Jumlah:</span>
                  {filteredUnitTotals.map((u) => (
                    <span
                      key={u.unit}
                      className="px-2 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-emerald-500/30 font-bold text-[11px]"
                    >
                      {formatQty(u.qty)} {u.unit}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 text-xs shrink-0">
              <span className="text-slate-400">Total Dibelanjakan:</span>
              <span className="text-sm sm:text-base font-bold num-tabular text-emerald-400">
                {formatRupiah(filteredTotalSpent)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Daily Grouped Transaction Cards (Money Lover style) */}
      {dailyGroups.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-slate-400 text-xs sm:text-sm border border-white/10">
          {expenses.length === 0
            ? "Belum ada catatan pengeluaran tersimpan. Gunakan formulir di atas atau impor dari chat WhatsApp untuk mulai mencatat."
            : "Belum ada catatan pengeluaran yang cocok dengan pencarian atau filter ini."}
        </div>
      ) : (
        <div className="space-y-3">
          {dailyGroups.map((group) => {
            const meta = formatDayGroupMeta(group.dateKey, todayKey);
            return (
              <section
                key={group.dateKey}
                aria-label={`Transaksi ${meta.fullLabel}`}
                className="glass-panel rounded-2xl overflow-hidden border border-white/10 shadow-md"
              >
                {/* Day Header */}
                <div className="px-3.5 sm:px-4 py-3 bg-slate-900/80 border-b border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center shrink-0">
                      <span className="text-lg sm:text-xl font-bold num-tabular text-white">
                        {meta.dayNumber}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">{meta.weekday}</span>
                        {meta.relativeLabel && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            {meta.relativeLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-normal text-slate-400 truncate">
                        {meta.monthYear ? `${meta.monthYear} • ` : ""}
                        {group.items.length} transaksi
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-medium text-slate-400 block">
                      {meta.relativeLabel === "Hari ini" ? "Total Hari Ini" : "Total Harian"}
                    </span>
                    <p className="text-sm sm:text-base font-bold num-tabular text-emerald-400">
                      {formatRupiah(group.totalSpent)}
                    </p>
                    {group.unpaidTotal > 0 && (
                      <p className="text-[10px] font-medium text-amber-400 num-tabular">
                        Bon: {formatRupiah(group.unpaidTotal)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Day Transaction Rows */}
                <div>
                  {group.items.map((exp) => (
                    <div
                      key={exp.id}
                      className="p-3.5 sm:p-4 hover:bg-white/[0.02] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 group border-b border-white/10 last:border-b-0"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Status Bon / Lunas Pill (Fitur #3) */}
                          <button
                            type="button"
                            onClick={() => onTogglePaymentStatus && onTogglePaymentStatus(exp)}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 transition-all cursor-pointer ${
                              exp.paymentStatus === "Bon / Tempo"
                                ? "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30"
                                : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                            }`}
                            title="Klik untuk ubah status Lunas / Bon"
                          >
                            {exp.paymentStatus === "Bon / Tempo" ? (
                              <>
                                <Clock className="w-2.5 h-2.5" /> Bon
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-2.5 h-2.5" /> Lunas
                              </>
                            )}
                          </button>

                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800/80 text-emerald-300 border border-emerald-500/20 flex items-center gap-1">
                            <Tag className="w-2.5 h-2.5 text-emerald-400" />
                            {exp.category || "Tanpa Kategori"}
                          </span>

                          {exp.category === "Jasa Tukang Borongan" && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              {exp.laborDetails?.weekNo ? `KJ • Pekan ke-${exp.laborDetails.weekNo}` : "KJ (Kuitansi Jasa)"}
                            </span>
                          )}

                          {group.dateKey === "unknown" && (
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-500" />
                              {formatDateIndo(exp.date)}
                            </span>
                          )}

                          {exp.vendor && (
                            <span className="text-[11px] text-slate-300 font-medium flex items-center gap-1 truncate">
                              <Store className="w-3 h-3 text-slate-500" />
                              {exp.vendor}
                            </span>
                          )}
                        </div>

                        <h4 className="text-sm font-semibold text-white group-hover:text-emerald-300 transition-colors">
                          {exp.itemName}
                        </h4>

                        <div className="flex items-center gap-2 text-xs font-normal text-slate-400 flex-wrap">
                          <span className="text-slate-300 num-tabular">
                            {exp.qty} {exp.unit} × {formatRupiah(exp.unitPrice)}
                          </span>
                          {exp.notes && (
                            <>
                              <span className="text-slate-600">•</span>
                              <span className="italic text-slate-400 text-[11px] truncate">{exp.notes}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Price & Actions */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 self-end sm:self-center w-full sm:w-auto pt-1 sm:pt-0">
                        <div className="text-right">
                          <p
                            className={`text-sm sm:text-base font-semibold num-tabular tracking-[-0.01em] ${
                              exp.paymentStatus === "Bon / Tempo" ? "text-amber-400" : "text-emerald-400"
                            }`}
                          >
                            {formatRupiah(exp.totalPrice)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          {/* Tombol Cetak / Download Kuitansi (PDF & PNG) */}
                          <button
                            type="button"
                            onClick={() => setSelectedKuitansiItem(exp)}
                            aria-label={`Cetak atau download kuitansi ${exp.itemName}`}
                            className="p-2 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/15 rounded-lg transition-colors cursor-pointer"
                            title="Cetak / Download Kuitansi (PDF & PNG)"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {exp.receiptUrl && (
                            <button
                              type="button"
                              onClick={() => setActiveReceiptModal(exp.receiptUrl || null)}
                              aria-label={`Lihat foto nota ${exp.itemName}`}
                              className="p-2 text-indigo-400 hover:bg-indigo-500/15 rounded-lg transition-colors cursor-pointer"
                              title="Lihat Foto Nota"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          )}

                          {onDuplicateExpense && (
                            <button
                              type="button"
                              onClick={() => onDuplicateExpense(exp)}
                              disabled={isLoading}
                              aria-label={`Duplikat transaksi ${exp.itemName}`}
                              className="p-2 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/15 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                              title="Duplikat Transaksi Ini"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onEditExpense(exp)}
                            disabled={isLoading}
                            aria-label={`Edit transaksi ${exp.itemName}`}
                            className="p-2 text-slate-400 hover:text-amber-400 hover:bg-amber-500/15 rounded-lg transition-colors cursor-pointer"
                            title="Edit Transaksi Ini"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Hapus catatan: "${exp.itemName}" (${formatRupiah(exp.totalPrice)})?`)) {
                                onDeleteExpense(exp.id);
                              }
                            }}
                            disabled={isLoading}
                            aria-label={`Hapus transaksi ${exp.itemName}`}
                            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Transaksi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Modal View Nota Image */}
      {activeReceiptModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveReceiptModal(null)}
        >
          <div
            className="glass-panel rounded-2xl p-4 max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-sm text-white">Bukti Nota / Kwitansi</h3>
              <button
                type="button"
                onClick={() => setActiveReceiptModal(null)}
                className="text-xs font-semibold px-2.5 py-1 bg-slate-800 text-slate-300 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="overflow-auto rounded-xl border border-white/10 flex-1 flex items-center justify-center bg-black/40 p-2">
              <img
                src={activeReceiptModal}
                alt="Nota Pembelian"
                className="max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal Cetak Kuitansi Resmi PDF */}
      {selectedKuitansiItem && (
        <ReceiptModal
          item={selectedKuitansiItem}
          onClose={() => setSelectedKuitansiItem(null)}
        />
      )}
    </div>
  );
};
