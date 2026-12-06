"use client";

import React from "react";
import {
  Plus,
  ScanText,
  MessageSquareText,
  Landmark,
  Trash2,
  Edit3,
} from "lucide-react";
import { ExpenseItem, IncomeItem } from "@/types/expense";
import { ExpenseList } from "@/components/ExpenseList";
import { ProjectFinancialMetrics } from "@/lib/projectMetrics";
import { formatDateDMonthY, formatRupiah } from "@/lib/utils";

export type FinanceSubTab = "transactions" | "cash" | "import";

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
  onOpenIncomeModal: () => void;
  onDeleteIncome: (id: string) => Promise<void>;
  onOpenReceiptImport: () => void;
  onOpenWhatsAppImport: () => void;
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
}) => {
  const sortedIncomes = [...incomes].sort((a, b) => {
    const tA = new Date(a.date).getTime() || 0;
    const tB = new Date(b.date).getTime() || 0;
    if (tA !== tB) return tB - tA;
    return (b.id || "").localeCompare(a.id || "");
  });

  const tabs: { id: FinanceSubTab; label: string }[] = [
    { id: "transactions", label: "Transaksi" },
    { id: "cash", label: "Kas & Rekening" },
    { id: "import", label: "Impor Data" },
  ];

  return (
    <div className="space-y-4">
      {/* Sub-section Switcher */}
      <div
        className="dash-card p-1 rounded-2xl grid grid-cols-3 gap-1"
        role="tablist"
        aria-label="Submenu Keuangan"
      >
        {tabs.map((tab) => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeSubTab(tab.id)}
              className={`py-2 px-1.5 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                isActive ? "force-white" : ""
              }`}
              style={{
                backgroundColor: isActive ? "var(--emerald-deep)" : "transparent",
                color: isActive ? "#FFFFFF" : "var(--text-secondary)",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. Transaksi (includes Upload Nota -> Finance > Transactions) */}
      {activeSubTab === "transactions" && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2
                className="text-base font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Transaksi Pengeluaran
              </h2>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {expenses.length} transaksi • Total{" "}
                <span className="font-semibold num-tabular">
                  {formatRupiah(metrics.actualConstructionCost)}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenReceiptImport}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer border"
                style={{
                  backgroundColor: "var(--amber-soft)",
                  borderColor: "var(--amber-border)",
                  color: "var(--amber-text)",
                }}
              >
                <ScanText className="w-3.5 h-3.5" />
                Upload Nota
              </button>
              <button
                type="button"
                onClick={onAddExpense}
                className="force-white inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: "var(--mint)",
                  color: "#ffffff",
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </div>
          </div>

          <ExpenseList
            expenses={expenses}
            onDeleteExpense={onDeleteExpense}
            onEditExpense={onEditExpense}
            onDuplicateExpense={onDuplicateExpense}
            onTogglePaymentStatus={onTogglePaymentStatus}
            isLoading={isLoading}
            categories={categories}
            externalStatusFilter={externalStatusFilter}
            externalSearchTerm={externalSearchTerm}
            externalCategoryFilter={externalCategoryFilter}
            externalDateFrom={externalDateFrom}
            externalDateTo={externalDateTo}
            filterTrigger={filterTrigger}
          />
        </div>
      )}

      {/* 2. Kas & Rekening (BCA Audi Income & Bank Balance) */}
      {activeSubTab === "cash" && (
        <div className="space-y-4">
          <section className="dash-hero-emerald rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--hero-subtext)" }}
                >
                  Saldo Tersedia • BCA Audi
                </p>
                <h2
                  className={`mt-1 text-2xl sm:text-3xl font-bold tracking-[-0.02em] num-tabular leading-tight ${
                    metrics.availableCashBalance >= 0 ? "force-white" : ""
                  }`}
                  style={{
                    color:
                      metrics.availableCashBalance >= 0 ? "#FFFFFF" : "#FECACA",
                  }}
                >
                  {formatRupiah(metrics.availableCashBalance)}
                </h2>
              </div>

              <button
                type="button"
                onClick={onOpenIncomeModal}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#087F5B",
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Uang Masuk
              </button>
            </div>

            <div
              className="pt-3.5 grid grid-cols-2 gap-3 border-t"
              style={{ borderColor: "var(--hero-divider)" }}
            >
              <div>
                <p className="text-xs font-normal" style={{ color: "var(--hero-subtext)" }}>
                  Total Uang Masuk ({incomes.length}x)
                </p>
                <p
                  className="force-white mt-0.5 text-sm font-semibold num-tabular"
                  style={{ color: "#FFFFFF" }}
                >
                  {formatRupiah(metrics.totalIncome)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-normal" style={{ color: "var(--hero-subtext)" }}>
                  Total Pengeluaran
                </p>
                <p
                  className="force-white mt-0.5 text-sm font-semibold num-tabular"
                  style={{ color: "#FFFFFF" }}
                >
                  {formatRupiah(metrics.actualConstructionCost)}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h3
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Riwayat Dana Masuk (BCA Audi)
              </h3>
              <button
                type="button"
                onClick={onOpenIncomeModal}
                className="text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                style={{ color: "var(--mint-text)" }}
              >
                <Edit3 className="w-3.5 h-3.5" />
                Kelola
              </button>
            </div>

            <div className="dash-card rounded-2xl overflow-hidden">
              {sortedIncomes.length === 0 ? (
                <div className="p-5 text-center space-y-2">
                  <div
                    className="w-10 h-10 rounded-xl mx-auto flex items-center justify-center"
                    style={{
                      backgroundColor: "var(--mint-soft)",
                      color: "var(--mint-text)",
                    }}
                  >
                    <Landmark className="w-5 h-5" />
                  </div>
                  <p
                    className="text-sm font-medium"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Belum ada catatan uang masuk
                  </p>
                  <button
                    type="button"
                    onClick={onOpenIncomeModal}
                    className="rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--mint-soft)",
                      color: "var(--mint-text)",
                    }}
                  >
                    + Tambah Uang Masuk BCA Audi
                  </button>
                </div>
              ) : (
                <ul
                  className="divide-y"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  {sortedIncomes.map((inc) => (
                    <li
                      key={inc.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-xs sm:text-sm font-semibold truncate"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {inc.description || "Dana Masuk"}
                        </p>
                        <p
                          className="mt-0.5 text-[11px] truncate"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {inc.account || "BCA Audi"} • {formatDateDMonthY(inc.date)}
                          {inc.notes ? ` • ${inc.notes}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="text-xs sm:text-sm font-semibold num-tabular"
                          style={{ color: "var(--mint-text)" }}
                        >
                          +{formatRupiah(Number(inc.amount) || 0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm("Hapus catatan uang masuk ini?")) {
                              onDeleteIncome(inc.id);
                            }
                          }}
                          aria-label="Hapus catatan uang masuk"
                          className="p-1.5 rounded-lg cursor-pointer"
                          style={{ color: "var(--text-muted)" }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      {/* 3. Impor Data (WhatsApp Import + Receipt OCR) */}
      {activeSubTab === "import" && (
        <div className="space-y-3">
          <div>
            <h2
              className="text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Impor Data Transaksi
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
              Masukkan beberapa pengeluaran sekaligus dari chat WhatsApp atau foto nota.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="dash-card rounded-2xl p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--mint-soft)",
                    color: "var(--mint-text)",
                  }}
                >
                  <MessageSquareText className="w-5 h-5" />
                </div>
                <h3
                  className="text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Impor Chat WhatsApp
                </h3>
                <p
                  className="text-xs font-normal leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Tempel catatan belanja dari grup atau chat WhatsApp untuk otomatis
                  dikonversi menjadi daftar transaksi.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenWhatsAppImport}
                className="force-white w-full rounded-xl py-2.5 px-4 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: "var(--mint)",
                  color: "#ffffff",
                }}
              >
                Buka Impor Chat WA
              </button>
            </div>

            <div className="dash-card rounded-2xl p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--orange-soft)",
                    color: "var(--orange-text)",
                  }}
                >
                  <ScanText className="w-5 h-5" />
                </div>
                <h3
                  className="text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Upload &amp; Scan Nota (OCR)
                </h3>
                <p
                  className="text-xs font-normal leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Ambil atau unggah foto struk toko bangunan untuk membaca item,
                  tanggal, dan total belanja secara otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenReceiptImport}
                className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: "var(--orange-soft)",
                  color: "var(--orange-text)",
                }}
              >
                Upload Foto Nota
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
