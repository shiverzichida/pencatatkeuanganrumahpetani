"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Calculator,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  TrendingDown,
  X,
} from "lucide-react";
import { ExpenseItem } from "@/types/expense";
import { ExpenseFormPrefill } from "@/components/ExpenseForm";
import { isInternalTransferExpense } from "@/lib/transactionMeta";
import { CategoryIconBox, getCategoryVisual } from "@/components/CategoryIcon";
import { formatDateDMonthY, formatRupiah, getTodayDateInput } from "@/lib/utils";

const STORAGE_KEY = "local_price_research";

const UNIT_OPTIONS = [
  "sak",
  "btg",
  "kubik",
  "dus",
  "pcs",
  "pick up",
  "meter",
  "lembar",
  "kg",
  "roll",
  "paket",
  "hari",
];

export interface PriceQuoteItem {
  id: string;
  itemName: string;
  category: string;
  vendor: string;
  unitPrice: number;
  unit: string;
  date: string;
  notes?: string;
  createdAt: string;
}

interface PriceResearchSectionProps {
  expenses: ExpenseItem[];
  categories: string[];
  onUseForExpense: (prefill: ExpenseFormPrefill) => void;
  onOpenCalculator: () => void;
  onShowToast: (message: string, type?: "success" | "info" | "error") => void;
}

type ResearchTab = "quotes" | "history";

interface QuoteGroup {
  key: string;
  displayName: string;
  category: string;
  unit: string;
  items: PriceQuoteItem[];
  minPrice: number;
  maxPrice: number;
  savings: number;
}

interface PurchaseHistoryGroup {
  key: string;
  itemName: string;
  category: string;
  unit: string;
  latestPrice: number;
  latestDate: string;
  latestVendor: string;
  minPrice: number;
  maxPrice: number;
  purchaseCount: number;
  vendors: string[];
}

export const PriceResearchSection: React.FC<PriceResearchSectionProps> = ({
  expenses,
  categories,
  onUseForExpense,
  onOpenCalculator,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<ResearchTab>("quotes");
  const [quotes, setQuotes] = useState<PriceQuoteItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form fields
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState(categories[0] || "Material Bangunan");
  const [vendor, setVendor] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [unit, setUnit] = useState("sak");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDate(getTodayDateInput());
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setQuotes(parsed as PriceQuoteItem[]);
          }
        }
      } catch (err) {
        console.error("Gagal memuat data riset harga", err);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const persistQuotes = (next: PriceQuoteItem[]) => {
    setQuotes(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      console.error("Gagal menyimpan riset harga", err);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setItemName("");
    setCategory(categories[0] || "Material Bangunan");
    setVendor("");
    setUnitPrice("");
    setUnit("sak");
    setDate(getTodayDateInput());
    setNotes("");
  };

  const handleOpenNewForm = () => {
    resetForm();
    setIsFormOpen(true);
    setActiveTab("quotes");
  };

  const handleEditQuote = (quote: PriceQuoteItem) => {
    setEditingId(quote.id);
    setItemName(quote.itemName);
    setCategory(quote.category || categories[0] || "Material Bangunan");
    setVendor(quote.vendor);
    setUnitPrice(String(quote.unitPrice));
    setUnit(quote.unit || "sak");
    setDate(quote.date || getTodayDateInput());
    setNotes(quote.notes || "");
    setIsFormOpen(true);
    setActiveTab("quotes");
  };

  const handleSubmitQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = itemName.trim();
    const cleanedVendor = vendor.trim();
    const numericPrice = Number(String(unitPrice).replace(/[^\d]/g, "")) || 0;

    if (!cleanedName || !cleanedVendor || numericPrice <= 0) {
      onShowToast("Lengkapi nama material, toko, dan harga satuan.", "error");
      return;
    }

    const nextDate = date || getTodayDateInput();
    if (editingId) {
      const updated = quotes.map((q) =>
        q.id === editingId
          ? {
              ...q,
              itemName: cleanedName,
              category: category || "Material Bangunan",
              vendor: cleanedVendor,
              unitPrice: numericPrice,
              unit: unit || "pcs",
              date: nextDate,
              notes: notes.trim(),
            }
          : q
      );
      persistQuotes(updated);
      onShowToast("✓ Data riset harga diperbarui!");
    } else {
      const newQuote: PriceQuoteItem = {
        id: `PRC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemName: cleanedName,
        category: category || "Material Bangunan",
        vendor: cleanedVendor,
        unitPrice: numericPrice,
        unit: unit || "pcs",
        date: nextDate,
        notes: notes.trim(),
        createdAt: new Date().toISOString(),
      };
      persistQuotes([newQuote, ...quotes]);
      onShowToast("✓ Harga survei berhasil disimpan!");
    }

    resetForm();
    setIsFormOpen(false);
  };

  const handleDeleteQuote = (id: string) => {
    const next = quotes.filter((q) => q.id !== id);
    persistQuotes(next);
    if (editingId === id) {
      resetForm();
      setIsFormOpen(false);
    }
    onShowToast("Catatan riset harga dihapus.", "info");
  };

  const normalizedQuery = searchTerm.trim().toLocaleLowerCase("id-ID");

  // Grouped survey quotes (grouped by item name to compare stores side-by-side)
  const quoteGroups = useMemo<QuoteGroup[]>(() => {
    const filtered = quotes.filter((q) => {
      if (!normalizedQuery) return true;
      const haystack = `${q.itemName} ${q.vendor} ${q.category} ${q.unit} ${q.notes || ""}`.toLocaleLowerCase("id-ID");
      return haystack.includes(normalizedQuery);
    });

    const map = new Map<string, PriceQuoteItem[]>();
    filtered.forEach((q) => {
      const key = q.itemName.trim().toLocaleLowerCase("id-ID");
      const list = map.get(key) || [];
      list.push(q);
      map.set(key, list);
    });

    return Array.from(map.entries())
      .map(([key, list]) => {
        const sorted = [...list].sort((a, b) => a.unitPrice - b.unitPrice);
        const minPrice = sorted[0].unitPrice;
        const maxPrice = sorted[sorted.length - 1].unitPrice;
        return {
          key,
          displayName: sorted[0].itemName,
          category: sorted[0].category,
          unit: sorted[0].unit,
          items: sorted,
          minPrice,
          maxPrice,
          savings: sorted.length > 1 ? maxPrice - minPrice : 0,
        };
      })
      .sort((a, b) => {
        const latestA = a.items.reduce(
          (acc, item) => (item.createdAt > acc ? item.createdAt : acc),
          ""
        );
        const latestB = b.items.reduce(
          (acc, item) => (item.createdAt > acc ? item.createdAt : acc),
          ""
        );
        return latestB.localeCompare(latestA);
      });
  }, [quotes, normalizedQuery]);

  // Dynamic purchase price history derived from real expenses
  const purchaseHistory = useMemo<PurchaseHistoryGroup[]>(() => {
    const eligible = expenses.filter(
      (item) =>
        !isInternalTransferExpense(item) &&
        Number(item.unitPrice) > 0 &&
        Boolean(item.itemName?.trim())
    );

    const map = new Map<string, ExpenseItem[]>();
    eligible.forEach((item) => {
      const unitNorm = (item.unit || "pcs").trim().toLocaleLowerCase("id-ID");
      const key = `${item.itemName.trim().toLocaleLowerCase("id-ID")}__${unitNorm}`;
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    });

    const groups: PurchaseHistoryGroup[] = Array.from(map.entries()).map(
      ([key, list]) => {
        const sortedByDate = [...list].sort((a, b) =>
          (b.date || "").localeCompare(a.date || "")
        );
        const latest = sortedByDate[0];
        const prices = list.map((x) => Number(x.unitPrice) || 0).filter((p) => p > 0);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const vendors = Array.from(
          new Set(
            list
              .map((x) => (x.vendor || "").trim())
              .filter(Boolean)
          )
        );
        return {
          key,
          itemName: latest.itemName.trim(),
          category: latest.category || "Lainnya",
          unit: latest.unit || "pcs",
          latestPrice: Number(latest.unitPrice) || 0,
          latestDate: latest.date || "",
          latestVendor: (latest.vendor || "").trim(),
          minPrice,
          maxPrice,
          purchaseCount: list.length,
          vendors,
        };
      }
    );

    const filtered = groups.filter((g) => {
      if (!normalizedQuery) return true;
      const haystack = `${g.itemName} ${g.category} ${g.unit} ${g.vendors.join(" ")}`.toLocaleLowerCase("id-ID");
      return haystack.includes(normalizedQuery);
    });

    return filtered.sort((a, b) => b.latestDate.localeCompare(a.latestDate));
  }, [expenses, normalizedQuery]);

  const comparableCount = useMemo(
    () => quoteGroups.filter((g) => g.items.length > 1).length,
    [quoteGroups]
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <h2
            className="text-lg font-bold tracking-[-0.015em] leading-snug"
            style={{ color: "var(--text-primary)" }}
          >
            Riset Harga
          </h2>
          <p
            className="text-xs font-normal mt-0.5 leading-snug"
            style={{ color: "var(--text-muted)" }}
          >
            Bandingkan penawaran toko &amp; cek riwayat harga beli
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCalculator}
            title="Kalkulator Material"
            aria-label="Buka Kalkulator Material"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold border cursor-pointer transition-colors active:opacity-80"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <Calculator className="w-3.5 h-3.5" style={{ color: "var(--emerald-deep)" }} />
            <span>Hitung</span>
          </button>

          <button
            type="button"
            onClick={handleOpenNewForm}
            className="force-white inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer transition-opacity active:opacity-85"
            style={{
              backgroundColor: "var(--emerald-deep)",
              color: "#FFFFFF",
            }}
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>Catat</span>
          </button>
        </div>
      </div>

      {/* Desktop 2-Column Layout: Left Controls/Summary + Right Price Comparison Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          {/* Compact Colorful Summary Bento Strip */}
          <div className="grid grid-cols-2 gap-2.5">
        <div
          className="rounded-2xl p-3.5 border"
          style={{
            backgroundColor: "var(--tile-lavender-bg)",
            borderColor: "var(--tile-lavender-border)",
          }}
        >
          <p
            className="text-xs font-medium leading-snug"
            style={{ color: "var(--tile-lavender-sub)" }}
          >
            Survei Tersimpan
          </p>
          <p
            className="mt-1 text-base font-bold num-tabular leading-snug"
            style={{ color: "var(--tile-lavender-text)" }}
          >
            {quotes.length} harga
          </p>
          <p
            className="mt-0.5 text-[11px] font-normal truncate"
            style={{ color: "var(--tile-lavender-sub)" }}
          >
            {comparableCount > 0
              ? `${comparableCount} item dibandingkan`
              : "Tambah 2 toko untuk banding"}
          </p>
        </div>

        <div
          className="rounded-2xl p-3.5 border"
          style={{
            backgroundColor: "var(--tile-sky-bg)",
            borderColor: "var(--tile-sky-border)",
          }}
        >
          <p
            className="text-xs font-medium leading-snug"
            style={{ color: "var(--tile-sky-sub)" }}
          >
            Referensi Riwayat Beli
          </p>
          <p
            className="mt-1 text-base font-bold num-tabular leading-snug"
            style={{ color: "var(--tile-sky-text)" }}
          >
            {purchaseHistory.length} item
          </p>
          <p
            className="mt-0.5 text-[11px] font-normal truncate"
            style={{ color: "var(--tile-sky-sub)" }}
          >
            Otomatis dari transaksi proyek
          </p>
        </div>
      </div>

      {/* Inline Add / Edit Price Survey Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmitQuote}
          className="dash-card rounded-2xl p-4 space-y-3"
          style={{ borderColor: "var(--emerald-deep)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3
              className="text-sm font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              {editingId ? "Edit Survei Harga" : "Catat Survei Harga Toko"}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setIsFormOpen(false);
              }}
              aria-label="Tutup form riset harga"
              className="p-1 rounded-lg cursor-pointer"
              style={{ color: "var(--text-muted)" }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="pr-item-name"
                className="block text-xs font-medium mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Nama Material / Item *
              </label>
              <input
                id="pr-item-name"
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Contoh: Semen Tiga Roda 50kg"
                className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="pr-vendor"
                  className="block text-xs font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Nama Toko / Supplier *
                </label>
                <input
                  id="pr-vendor"
                  type="text"
                  required
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  placeholder="Contoh: TB Makmur"
                  className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="pr-category"
                  className="block text-xs font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Kategori
                </label>
                <select
                  id="pr-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label
                  htmlFor="pr-price"
                  className="block text-xs font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Harga Satuan (Rp) *
                </label>
                <input
                  id="pr-price"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  required
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  placeholder="68000"
                  className="w-full rounded-xl px-3 py-2 text-xs num-tabular border outline-none"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="pr-unit"
                  className="block text-xs font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Satuan
                </label>
                <select
                  id="pr-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-xl px-2.5 py-2 text-xs border outline-none"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="pr-date"
                  className="block text-xs font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Tanggal Survei
                </label>
                <input
                  id="pr-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-xs num-tabular border outline-none"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="pr-notes"
                  className="block text-xs font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Catatan (Opsional)
                </label>
                <input
                  id="pr-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Free ongkir, tempo..."
                  className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setIsFormOpen(false);
              }}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold border cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--text-secondary)",
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              className="force-white rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: "var(--emerald-deep)",
                color: "#FFFFFF",
              }}
            >
              {editingId ? "Simpan Perubahan" : "Simpan Survei"}
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div
        className="dash-card rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5"
        style={{ borderColor: "var(--border-strong)" }}
      >
        <Search className="w-4 h-4 shrink-0" style={{ color: "var(--emerald-deep)" }} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari nama material, toko, atau kategori..."
          aria-label="Cari riset harga material"
          className="w-full bg-transparent text-xs outline-none"
          style={{ color: "var(--text-primary)" }}
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            aria-label="Hapus pencarian"
            className="p-0.5 rounded cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Sub-Tabs */}
      <div
        className="dash-card p-1 rounded-2xl grid grid-cols-2 gap-1"
        role="tablist"
        aria-label="Mode Riset Harga"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "quotes"}
          onClick={() => setActiveTab("quotes")}
          className={`py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "quotes" ? "force-white" : ""
          }`}
          style={{
            backgroundColor:
              activeTab === "quotes" ? "var(--emerald-deep)" : "transparent",
            color: activeTab === "quotes" ? "#FFFFFF" : "var(--text-secondary)",
          }}
        >
          Daftar Riset ({quotes.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "history"}
          onClick={() => setActiveTab("history")}
          className={`py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "history" ? "force-white" : ""
          }`}
          style={{
            backgroundColor:
              activeTab === "history" ? "var(--emerald-deep)" : "transparent",
            color: activeTab === "history" ? "#FFFFFF" : "var(--text-secondary)",
          }}
        >
          Riwayat Beli ({purchaseHistory.length})
        </button>
      </div>
        </div>

        <div className="lg:col-span-8 space-y-3">
          {/* TAB 1: Daftar Riset (Comparison Cards) */}
      {activeTab === "quotes" && (
        <div className="space-y-3">
          {quoteGroups.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center space-y-3">
              <div
                className="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center"
                style={{
                  backgroundColor: "var(--emerald-soft)",
                  color: "var(--emerald-text)",
                }}
              >
                <Tag className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p
                  className="text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {searchTerm
                    ? "Tidak ada survei yang cocok"
                    : "Belum ada catatan riset harga"}
                </p>
                <p
                  className="text-xs leading-relaxed max-w-xs mx-auto"
                  style={{ color: "var(--text-muted)" }}
                >
                  {searchTerm
                    ? "Coba kata kunci lain atau cek tab Riwayat Beli."
                    : "Catat harga dari 2 atau lebih toko bangunan dengan nama material sama untuk membandingkan harga termurah secara otomatis."}
                </p>
              </div>
              {!searchTerm && (
                <button
                  type="button"
                  onClick={handleOpenNewForm}
                  className="force-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--emerald-deep)",
                    color: "#FFFFFF",
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Catat Survei Pertama
                </button>
              )}
            </div>
          ) : (
            quoteGroups.map((group) => {
              const catColor = getCategoryVisual(group.category);
              return (
              <section
                key={group.key}
                className="dash-card rounded-2xl overflow-hidden"
              >
                <div
                  className="px-4 py-3 flex items-center justify-between gap-2 border-b"
                  style={{
                    backgroundColor: catColor.bg,
                    borderColor: catColor.border,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        color: catColor.accent,
                      }}
                    >
                      <catColor.icon className="w-4 h-4" strokeWidth={2.2} />
                    </span>
                    <div className="min-w-0">
                      <h3
                        className="text-[13px] font-semibold truncate leading-snug"
                        style={{ color: catColor.text }}
                      >
                        {group.displayName}
                      </h3>
                      <p
                        className="text-[11px] font-normal truncate mt-0.5"
                        style={{ color: catColor.sub }}
                      >
                        {group.category} • {group.items.length} toko
                      </p>
                    </div>
                  </div>

                  {group.savings > 0 && (
                    <span
                      className="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold num-tabular"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--tile-mint-text)",
                      }}
                    >
                      <TrendingDown className="w-3 h-3" />
                      Hemat {formatRupiah(group.savings)}/{group.unit}
                    </span>
                  )}
                </div>

                <ul
                  className="divide-y"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  {group.items.map((quote, idx) => {
                    const isCheapest = group.items.length > 1 && idx === 0;
                    return (
                      <li
                        key={quote.id}
                        className="px-4 py-3 space-y-2"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Store
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: "var(--emerald-deep)" }}
                              />
                              <span
                                className="text-xs font-semibold truncate"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {quote.vendor}
                              </span>
                              {isCheapest && (
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none"
                                  style={{
                                    backgroundColor: "var(--emerald-soft)",
                                    color: "var(--emerald-text)",
                                  }}
                                >
                                  Termurah
                                </span>
                              )}
                            </div>
                            <p
                              className="text-[11px] font-normal mt-0.5 num-tabular"
                              style={{ color: "var(--text-muted)" }}
                            >
                              Survei {formatDateDMonthY(quote.date)}
                              {quote.notes ? ` • ${quote.notes}` : ""}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <p
                              className="text-[13px] font-semibold num-tabular leading-snug"
                              style={{
                                color: isCheapest
                                  ? "var(--emerald-deep)"
                                  : "var(--text-primary)",
                              }}
                            >
                              {formatRupiah(quote.unitPrice)}
                            </p>
                            <p
                              className="text-[11px] font-normal"
                              style={{ color: "var(--text-muted)" }}
                            >
                              per {quote.unit}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUseForExpense({
                                date: getTodayDateInput(),
                                category: quote.category,
                                itemName: quote.itemName,
                                qty: 1,
                                unit: quote.unit,
                                unitPrice: quote.unitPrice,
                                vendor: quote.vendor,
                                paymentStatus: "Lunas",
                                notes: quote.notes || "",
                                nonce: Date.now(),
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                            style={{
                              backgroundColor: "var(--emerald-soft)",
                              color: "var(--emerald-text)",
                            }}
                          >
                            <ShoppingBag className="w-3 h-3" />
                            Catat Beli
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleEditQuote(quote)}
                              aria-label={`Edit survei ${quote.itemName} di ${quote.vendor}`}
                              className="p-1.5 rounded-lg cursor-pointer"
                              style={{
                                backgroundColor: "var(--bg-subtle)",
                                color: "var(--text-secondary)",
                              }}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuote(quote.id)}
                              aria-label={`Hapus survei ${quote.itemName} di ${quote.vendor}`}
                              className="p-1.5 rounded-lg cursor-pointer"
                              style={{
                                backgroundColor: "var(--danger-soft)",
                                color: "var(--danger-text)",
                              }}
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

      {/* TAB 2: Riwayat Beli (Auto-extracted from Expenses) */}
      {activeTab === "history" && (
        <div className="space-y-2.5">
          {purchaseHistory.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center space-y-1.5">
              <p
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                {searchTerm
                  ? "Item tidak ditemukan di riwayat beli"
                  : "Belum ada riwayat harga pembelian"}
              </p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Harga satuan dari setiap pengeluaran proyek akan otomatis muncul di sini sebagai patokan belanja.
              </p>
            </div>
          ) : (
            <div className="dash-card rounded-2xl overflow-hidden">
              <ul
                className="divide-y"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                {purchaseHistory.map((item) => {
                  const hasRange = item.maxPrice > item.minPrice;
                  return (
                    <li
                      key={item.key}
                      className="px-4 py-3 space-y-2"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <CategoryIconBox category={item.category} size="md" />
                          <div className="min-w-0 flex-1">
                            <p
                              className="text-[13px] font-semibold truncate leading-snug"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {item.itemName}
                            </p>
                            <p
                              className="text-xs font-normal truncate mt-0.5"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {item.category}
                              {item.latestVendor ? ` • ${item.latestVendor}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p
                            className="text-[13px] font-semibold num-tabular leading-snug"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {formatRupiah(item.latestPrice)}
                          </p>
                          <p
                            className="text-[11px] font-normal"
                            style={{ color: "var(--text-muted)" }}
                          >
                            per {item.unit}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap text-[11px] num-tabular">
                          <span
                            className="rounded-full px-2 py-0.5 font-medium"
                            style={{
                              backgroundColor: "var(--bg-sage)",
                              color: "var(--emerald-text)",
                            }}
                          >
                            {item.purchaseCount}× beli
                          </span>
                          {hasRange ? (
                            <span style={{ color: "var(--text-secondary)" }}>
                              Min {formatRupiah(item.minPrice)} • Maks{" "}
                              {formatRupiah(item.maxPrice)}
                            </span>
                          ) : (
                            <span style={{ color: "var(--text-muted)" }}>
                              Terakhir {formatDateDMonthY(item.latestDate)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onUseForExpense({
                              date: getTodayDateInput(),
                              category: item.category,
                              itemName: item.itemName,
                              qty: 1,
                              unit: item.unit,
                              unitPrice: item.latestPrice,
                              vendor: item.latestVendor,
                              paymentStatus: "Lunas",
                              nonce: Date.now(),
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: "var(--emerald-soft)",
                            color: "var(--emerald-text)",
                          }}
                        >
                          <ShoppingBag className="w-3 h-3" />
                          Beli Lagi
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
        </div>
      </div>
    </div>
  );
};
