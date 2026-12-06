"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  Plus,
  Search,
  Share2,
  Wallet,
} from "lucide-react";
import { ExpenseItem } from "@/types/expense";
import { SpendingPieChart } from "@/components/SpendingPieChart";
import { ProjectFinancialMetrics } from "@/lib/projectMetrics";
import { isInternalTransferExpense } from "@/lib/transactionMeta";
import { getCategoryColorVars } from "@/lib/categoryColors";
import { formatDateDMonthY, formatRupiah } from "@/lib/utils";

interface HomeDashboardProps {
  expenses: ExpenseItem[];
  metrics: ProjectFinancialMetrics;
  onOpenSearch: () => void;
  onOpenCashAccounts: () => void;
  onOpenTransactions: (statusFilter?: "ALL" | "Lunas" | "Bon") => void;
  onOpenBudgetBreakdown: () => void;
  onOpenLaborRecap: () => void;
  onOpenProjectRecapPrint: () => void;
  onSelectTransaction: (item: ExpenseItem) => void;
  onMarkPaid: (item: ExpenseItem) => void;
  onAddNewExpense: () => void;
  onAddNewIncome: () => void;
  onRecordNextContractorWeek: (nextWeekNo: number) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  expenses,
  metrics,
  onOpenSearch,
  onOpenCashAccounts,
  onOpenTransactions,
  onOpenBudgetBreakdown,
  onOpenLaborRecap,
  onOpenProjectRecapPrint,
  onSelectTransaction,
  onMarkPaid,
  onAddNewExpense,
  onAddNewIncome,
  onRecordNextContractorWeek,
}) => {
  const [showAllCategories, setShowAllCategories] = useState(false);

  const projectExpenses = useMemo(
    () => expenses.filter((item) => !isInternalTransferExpense(item)),
    [expenses]
  );

  const {
    actualConstructionCost,
    approvedBudget,
    pessimisticBudget,
    remainingBudget,
    utilizationPercent,
    totalIncome,
    availableCashBalance,
    outstandingUnpaidTotal,
    unpaidItems,
    recentTransactions,
    categoryMetrics,
    contractorMetric,
  } = metrics;

  const isOverBudget =
    approvedBudget > 0 && actualConstructionCost > approvedBudget;
  const isOverPessimistic =
    pessimisticBudget > 0 && actualConstructionCost > pessimisticBudget;
  const isNearLimit = !isOverBudget && utilizationPercent >= 85;
  const clampedProgress = Math.min(Math.max(utilizationPercent, 0), 100);

  const formattedUtilization =
    utilizationPercent % 1 === 0
      ? `${utilizationPercent}%`
      : `${utilizationPercent.toFixed(1).replace(".", ",")}%`;

  const displayedCategories = showAllCategories
    ? categoryMetrics
    : categoryMetrics.slice(0, 5);

  const unpaidNonLaborItems = unpaidItems.filter(
    (item) =>
      item.category !== "Jasa Tukang Borongan" &&
      item.category !== "Jasa Tukang Lainnya"
  );

  return (
    <div className="space-y-4">
      {/* A. Project Financial Summary — Primary Vibrant Focal Card */}
      <section
        aria-label="Ringkasan Keuangan Proyek"
        className="dash-hero-emerald rounded-3xl p-4 sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className="text-xs font-medium tracking-normal leading-snug"
              style={{ color: "var(--hero-subtext)" }}
            >
              Biaya Konstruksi Terpakai
            </p>
            <h2
              className="hero-fg mt-1 text-[1.875rem] sm:text-[2.125rem] font-bold tracking-[-0.02em] num-tabular leading-[1.15]"
              style={{ color: "var(--hero-text)" }}
            >
              {formatRupiah(actualConstructionCost)}
            </h2>
          </div>

          <span
            className={`shrink-0 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold num-tabular leading-none ${
              isOverBudget
                ? "force-white"
                : isNearLimit
                ? "force-charcoal"
                : "hero-fg"
            }`}
            style={{
              backgroundColor: isOverBudget
                ? "#E11D48"
                : isNearLimit
                ? "#FFAA00"
                : "var(--hero-pill-bg)",
              color: isOverBudget
                ? "#FFFFFF"
                : isNearLimit
                ? "#18291B"
                : "var(--hero-text)",
              border:
                isOverBudget || isNearLimit
                  ? "1px solid transparent"
                  : "1px solid var(--hero-pill-border)",
            }}
          >
            {formattedUtilization} terpakai
          </span>
        </div>

        {/* Progress Indicator */}
        <div className="mt-4">
          <div
            className="h-2.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: "var(--hero-track)" }}
            role="progressbar"
            aria-valuenow={Math.round(clampedProgress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Persentase realisasi anggaran konstruksi"
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${clampedProgress}%`,
                backgroundColor: isOverBudget
                  ? "#FDA4AF"
                  : isNearLimit
                  ? "#FFAA00"
                  : "var(--hero-bar-mint)",
              }}
            />
          </div>
        </div>

        {/* Approved & Remaining Budget with circular accents */}
        <div
          className="mt-4 pt-3.5 grid grid-cols-2 gap-3 border-t"
          style={{ borderColor: "var(--hero-divider)" }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="hero-fg w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--hero-pill-bg)",
                color: "var(--hero-text)",
              }}
            >
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p
                className="text-[11px] font-normal leading-snug truncate"
                style={{ color: "var(--hero-subtext)" }}
              >
                Anggaran RAB
              </p>
              <p
                className="hero-fg mt-0.5 text-xs sm:text-sm font-semibold num-tabular truncate leading-snug"
                style={{ color: "var(--hero-text)" }}
              >
                {formatRupiah(approvedBudget)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="hero-fg w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--hero-pill-bg)",
                color: "var(--hero-text)",
              }}
            >
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p
                className="text-[11px] font-normal leading-snug truncate"
                style={{ color: "var(--hero-subtext)" }}
              >
                {remainingBudget >= 0 ? "Sisa Anggaran" : "Melebihi RAB"}
              </p>
              <p
                className={`mt-0.5 text-xs sm:text-sm font-semibold num-tabular truncate leading-snug ${
                  remainingBudget >= 0 ? "hero-fg" : ""
                }`}
                style={{
                  color:
                    remainingBudget >= 0 ? "var(--hero-text)" : "#FFD786",
                }}
              >
                {formatRupiah(Math.abs(remainingBudget))}
              </p>
            </div>
          </div>
        </div>

        {/* Semantic Threshold Warning (only when needed) */}
        {(isOverPessimistic || isOverBudget || isNearLimit) && (
          <div
            className={`mt-3.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              isOverPessimistic || isOverBudget ? "" : "force-charcoal"
            }`}
            style={{
              backgroundColor:
                isOverPessimistic || isOverBudget ? "#FCE3E9" : "#FFD786",
              color: isOverPessimistic || isOverBudget ? "#9F1239" : "#18291B",
            }}
          >
            {isOverPessimistic
              ? `Melampaui batas pesimis (${formatRupiah(pessimisticBudget)}). Evaluasi pos biaya selanjutnya.`
              : isOverBudget
              ? `Melewati anggaran disetujui. Sisa cadangan pesimis: ${formatRupiah(
                  Math.max(pessimisticBudget - actualConstructionCost, 0)
                )}.`
              : `Penggunaan anggaran sudah mencapai ${formattedUtilization}. Pantau sisa belanja.`}
          </div>
        )}
      </section>

      {/* B. Quick Action Pills (Threads-style colorful pill bar) */}
      <section aria-label="Aksi Cepat" className="flex items-center gap-2">
        <button
          type="button"
          onClick={onAddNewExpense}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-4 text-xs sm:text-sm font-semibold shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
          style={{
            backgroundColor: "var(--cta-primary-bg)",
            color: "var(--cta-primary-fg)",
          }}
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
          <span>Pengeluaran</span>
        </button>

        <button
          type="button"
          onClick={onAddNewIncome}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-4 text-xs sm:text-sm font-semibold shadow-sm transition-transform active:scale-[0.98] cursor-pointer border"
          style={{
            backgroundColor: "var(--cta-secondary-bg)",
            color: "var(--cta-secondary-fg)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <ArrowDownLeft className="w-4 h-4 shrink-0" strokeWidth={2.4} />
          <span>Pemasukan</span>
        </button>

        <button
          type="button"
          onClick={onOpenProjectRecapPrint}
          aria-label="Bagikan atau Unduh Rekap Proyek"
          title="Unduh Rekap PNG / PDF"
          className="dash-card w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
          style={{ color: "var(--text-primary)" }}
        >
          <Share2 className="w-4 h-4" />
        </button>
      </section>

      {/* C. 2x2 Colorful Pastel Bento Grid (Ringkasan & Laporan) */}
      <section aria-label="Ringkasan Berwarna" className="grid grid-cols-2 gap-3">
        {/* Tile 1: Saldo Kas Proyek (Soft Mint Green) */}
        <button
          type="button"
          onClick={onOpenCashAccounts}
          className="rounded-2xl p-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer border space-y-2"
          style={{
            backgroundColor:
              availableCashBalance >= 0
                ? "var(--tile-mint-bg)"
                : "var(--tile-rose-bg)",
            borderColor:
              availableCashBalance >= 0
                ? "var(--tile-mint-border)"
                : "var(--tile-rose-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-xs"
              style={{
                backgroundColor: "var(--bg-surface)",
                color:
                  availableCashBalance >= 0
                    ? "var(--tile-mint-text)"
                    : "var(--tile-rose-text)",
              }}
            >
              <Wallet className="w-4 h-4" />
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{
                color:
                  availableCashBalance >= 0
                    ? "var(--tile-mint-sub)"
                    : "var(--tile-rose-sub)",
              }}
            />
          </div>
          <div className="min-w-0">
            <p
              className="text-xs font-medium leading-snug truncate"
              style={{
                color:
                  availableCashBalance >= 0
                    ? "var(--tile-mint-sub)"
                    : "var(--tile-rose-sub)",
              }}
            >
              Saldo Kas Proyek
            </p>
            <p
              className="mt-0.5 text-[15px] sm:text-base font-bold tracking-[-0.015em] num-tabular truncate leading-snug"
              style={{
                color:
                  availableCashBalance >= 0
                    ? "var(--tile-mint-text)"
                    : "var(--tile-rose-text)",
              }}
            >
              {formatRupiah(availableCashBalance)}
            </p>
            <p
              className="mt-0.5 text-[11px] font-normal num-tabular truncate"
              style={{
                color:
                  availableCashBalance >= 0
                    ? "var(--tile-mint-sub)"
                    : "var(--tile-rose-sub)",
              }}
            >
              Masuk {formatRupiah(totalIncome)}
            </p>
          </div>
        </button>

        {/* Tile 2: Belum Dibayar (Soft Warm Gold / Marigold) */}
        <button
          type="button"
          onClick={() =>
            onOpenTransactions(unpaidItems.length > 0 ? "Bon" : "ALL")
          }
          className="rounded-2xl p-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer border space-y-2"
          style={{
            backgroundColor: "var(--tile-gold-bg)",
            borderColor: "var(--tile-gold-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-xs"
              style={{
                backgroundColor: "var(--bg-surface)",
                color: "var(--tile-gold-text)",
              }}
            >
              <Clock className="w-4 h-4" />
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--tile-gold-sub)" }}
            />
          </div>
          <div className="min-w-0">
            <p
              className="text-xs font-medium leading-snug truncate"
              style={{ color: "var(--tile-gold-sub)" }}
            >
              Belum Dibayar
            </p>
            <p
              className="mt-0.5 text-[15px] sm:text-base font-bold tracking-[-0.015em] num-tabular truncate leading-snug"
              style={{ color: "var(--tile-gold-text)" }}
            >
              {formatRupiah(outstandingUnpaidTotal)}
            </p>
            <p
              className="mt-0.5 text-[11px] font-medium truncate"
              style={{ color: "var(--tile-gold-sub)" }}
            >
              {unpaidItems.length > 0
                ? `${unpaidItems.length} tagihan aktif`
                : "Semua lunas"}
            </p>
          </div>
        </button>

        {/* Tile 3: Rekap Proyek (Soft Sky Blue) */}
        <button
          type="button"
          onClick={onOpenProjectRecapPrint}
          className="rounded-2xl p-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer border space-y-2"
          style={{
            backgroundColor: "var(--tile-sky-bg)",
            borderColor: "var(--tile-sky-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-xs"
              style={{
                backgroundColor: "var(--bg-surface)",
                color: "var(--tile-sky-text)",
              }}
            >
              <Download className="w-4 h-4" />
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--tile-sky-sub)" }}
            />
          </div>
          <div className="min-w-0">
            <p
              className="text-xs font-medium leading-snug truncate"
              style={{ color: "var(--tile-sky-sub)" }}
            >
              Rekap Proyek
            </p>
            <p
              className="mt-0.5 text-[14px] font-bold truncate leading-snug"
              style={{ color: "var(--tile-sky-text)" }}
            >
              Unduh PNG &amp; PDF
            </p>
            <p
              className="mt-0.5 text-[11px] font-normal num-tabular truncate"
              style={{ color: "var(--tile-sky-sub)" }}
            >
              {projectExpenses.length} transaksi tercatat
            </p>
          </div>
        </button>

        {/* Tile 4: Rekap Tukang (Soft Rose Coral) */}
        <button
          type="button"
          onClick={onOpenLaborRecap}
          className="rounded-2xl p-3.5 text-left transition-transform active:scale-[0.98] cursor-pointer border space-y-2"
          style={{
            backgroundColor: "var(--tile-rose-bg)",
            borderColor: "var(--tile-rose-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-xs"
              style={{
                backgroundColor: "var(--bg-surface)",
                color: "var(--tile-rose-text)",
              }}
            >
              <ClipboardList className="w-4 h-4" />
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--tile-rose-sub)" }}
            />
          </div>
          <div className="min-w-0">
            <p
              className="text-xs font-medium leading-snug truncate"
              style={{ color: "var(--tile-rose-sub)" }}
            >
              Rekap Tukang
            </p>
            <p
              className="mt-0.5 text-[14px] font-bold truncate leading-snug"
              style={{ color: "var(--tile-rose-text)" }}
            >
              Kuitansi KJ
            </p>
            <p
              className="mt-0.5 text-[11px] font-normal num-tabular truncate"
              style={{ color: "var(--tile-rose-sub)" }}
            >
              {contractorMetric.weeksRecorded} pekan dibayar
            </p>
          </div>
        </button>
      </section>

      {/* D. Komposisi Pengeluaran (Donut Chart) */}
      <SpendingPieChart
        expenses={projectExpenses}
        onOpenBudgetBreakdown={onOpenBudgetBreakdown}
      />

      {/* E. Recent Transactions (Latest 5 with colorful category badges) */}
      <section aria-labelledby="home-recent-title" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3
            id="home-recent-title"
            className="text-sm font-semibold tracking-[-0.01em] leading-snug"
            style={{ color: "var(--text-primary)" }}
          >
            Transaksi Terbaru
          </h3>
          <button
            type="button"
            onClick={() => onOpenTransactions("ALL")}
            className="text-xs font-semibold inline-flex items-center gap-0.5 py-1 cursor-pointer"
            style={{ color: "var(--emerald-deep)" }}
          >
            Lihat semua
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Search Transactions Trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Cari transaksi"
          className="dash-card w-full rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors active:opacity-85 cursor-pointer"
          style={{ borderColor: "var(--border-strong)" }}
        >
          <Search
            className="w-4 h-4 shrink-0"
            style={{ color: "var(--emerald-deep)" }}
          />
          <span
            className="text-xs font-normal truncate flex-1"
            style={{ color: "var(--text-muted)" }}
          >
            Cari transaksi (barang, toko, kategori, tanggal)...
          </span>
        </button>

        <div className="dash-card rounded-2xl overflow-hidden">
          {recentTransactions.length === 0 ? (
            <div className="p-5 text-center space-y-2.5">
              <p
                className="text-sm font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                Belum ada transaksi tercatat
              </p>
              <button
                type="button"
                onClick={onAddNewExpense}
                className="force-white inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: "var(--emerald-deep)",
                  color: "#FFFFFF",
                }}
              >
                Catat Pengeluaran Pertama
              </button>
            </div>
          ) : (
            <ul
              className="divide-y"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              {recentTransactions.map((item) => {
                const isBon = item.paymentStatus === "Bon / Tempo";
                const catColor = getCategoryColorVars(item.category);
                return (
                  <li
                    key={item.id}
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTransaction(item)}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-2.5 text-left transition-colors active:opacity-75 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          aria-hidden="true"
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                          style={{
                            backgroundColor: catColor.bg,
                            borderColor: catColor.border,
                          }}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: catColor.dot }}
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className="text-[13px] font-semibold truncate leading-snug"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {item.itemName || "Pengeluaran"}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                            <span
                              className="inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold truncate max-w-[140px] leading-none"
                              style={{
                                backgroundColor: catColor.bg,
                                color: catColor.text,
                              }}
                            >
                              {item.category || "Tanpa Kategori"}
                            </span>
                            <span
                              className="text-[11px] font-normal shrink-0 num-tabular"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {formatDateDMonthY(item.date)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className="text-[13px] font-semibold num-tabular leading-snug"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {formatRupiah(Number(item.totalPrice) || 0)}
                        </p>
                        <span
                          className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-none"
                          style={{
                            backgroundColor: isBon
                              ? "var(--tile-gold-bg)"
                              : "var(--tile-mint-bg)",
                            color: isBon
                              ? "var(--tile-gold-text)"
                              : "var(--tile-mint-text)",
                            border: isBon
                              ? "1px solid var(--tile-gold-border)"
                              : "1px solid var(--tile-mint-border)",
                          }}
                        >
                          {isBon ? "Bon" : "Lunas"}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* F. Budget by Category (Realisasi vs Anggaran) */}
      <section
        aria-labelledby="home-budget-category-title"
        className="space-y-2.5"
      >
        <div className="flex items-center justify-between px-0.5">
          <div>
            <h3
              id="home-budget-category-title"
              className="text-sm font-semibold tracking-[-0.01em] leading-snug"
              style={{ color: "var(--text-primary)" }}
            >
              Realisasi vs Anggaran
            </h3>
            <p
              className="text-[11px] font-normal num-tabular leading-snug"
              style={{ color: "var(--text-muted)" }}
            >
              RAB {formatRupiah(approvedBudget)} • Pesimis{" "}
              {formatRupiah(pessimisticBudget)}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBudgetBreakdown}
            className="text-xs font-semibold inline-flex items-center gap-0.5 py-1 cursor-pointer shrink-0"
            style={{ color: "var(--emerald-deep)" }}
          >
            Rincian
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="dash-card rounded-2xl overflow-hidden">
          <div className="p-4 space-y-3.5">
            {displayedCategories.length === 0 ? (
              <p
                className="text-xs font-normal text-center py-2"
                style={{ color: "var(--text-muted)" }}
              >
                Belum ada pos anggaran terdaftar.
              </p>
            ) : (
              displayedCategories.map((cat) => {
                const barPct = Math.min(Math.max(cat.utilizationPercent, 0), 100);
                const catColor = getCategoryColorVars(cat.category);
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="flex items-center gap-2 text-xs font-semibold truncate leading-snug"
                        style={{ color: "var(--text-primary)" }}
                      >
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: catColor.dot }}
                        />
                        <span className="truncate">{cat.category}</span>
                      </span>
                      <span
                        className="text-xs font-semibold num-tabular shrink-0 leading-snug"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {formatRupiah(cat.actualCost)}
                      </span>
                    </div>

                    <div
                      className="h-2 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: "var(--bg-track)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor: cat.isOverBudget
                            ? "var(--danger)"
                            : cat.isNearLimit
                            ? "var(--amber)"
                            : catColor.dot,
                        }}
                      />
                    </div>

                    <div
                      className="flex items-center justify-between text-xs font-normal num-tabular leading-snug"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <span>
                        {cat.utilizationPercent}% • RAB{" "}
                        {formatRupiah(cat.approvedBudget)}
                      </span>
                      <span
                        className="font-medium"
                        style={{
                          color: cat.isOverBudget
                            ? "var(--danger-text)"
                            : cat.isNearLimit
                            ? "var(--amber-text)"
                            : "var(--emerald-text)",
                        }}
                      >
                        {cat.remaining >= 0
                          ? `Sisa ${formatRupiah(cat.remaining)}`
                          : `Lebih ${formatRupiah(Math.abs(cat.remaining))}`}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {categoryMetrics.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllCategories((prev) => !prev)}
              className="w-full py-3 border-t text-xs font-bold text-center cursor-pointer transition-colors"
              style={{
                backgroundColor: "var(--tile-lavender-bg)",
                borderColor: "var(--border-subtle)",
                color: "var(--tile-lavender-text)",
              }}
            >
              {showAllCategories
                ? "Tampilkan lebih ringkas"
                : `Tampilkan semua (${categoryMetrics.length} kategori)`}
            </button>
          )}
        </div>
      </section>

      {/* G. Upcoming Payments */}
      <section aria-labelledby="home-upcoming-title" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3
            id="home-upcoming-title"
            className="text-sm font-semibold tracking-[-0.01em] leading-snug"
            style={{ color: "var(--text-primary)" }}
          >
            Pembayaran Mendatang
          </h3>
        </div>

        <div
          className="dash-card rounded-2xl divide-y overflow-hidden"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {/* 1. Outstanding Invoices (Bon / Tempo) */}
          <div
            className="p-4 space-y-2.5"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <p
                className="text-xs font-semibold leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                Tagihan / Bon Toko
              </p>
              {unpaidNonLaborItems.length > 0 && (
                <span
                  className="text-xs font-semibold px-2.5 py-0.5 rounded-full num-tabular"
                  style={{
                    backgroundColor: "var(--tile-gold-bg)",
                    color: "var(--tile-gold-text)",
                    border: "1px solid var(--tile-gold-border)",
                  }}
                >
                  {unpaidNonLaborItems.length} belum lunas
                </span>
              )}
            </div>

            {unpaidNonLaborItems.length === 0 ? (
              <p
                className="text-xs font-normal"
                style={{ color: "var(--text-muted)" }}
              >
                Tidak ada tagihan material yang belum dibayar.
              </p>
            ) : (
              <ul className="space-y-2">
                {unpaidNonLaborItems.slice(0, 4).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5"
                    style={{
                      backgroundColor: "var(--tile-gold-bg)",
                      borderLeft: "3px solid var(--amber)",
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-xs font-semibold truncate leading-snug"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {item.itemName}
                      </p>
                      <div
                        className="text-xs font-normal flex items-center gap-1 min-w-0 mt-0.5 leading-snug"
                        style={{ color: "var(--tile-gold-sub)" }}
                      >
                        <span className="truncate">
                          {item.vendor || item.category}
                        </span>
                        <span aria-hidden="true" className="shrink-0">
                          •
                        </span>
                        <span className="shrink-0 num-tabular">
                          {formatDateDMonthY(item.date)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-xs font-semibold num-tabular"
                        style={{ color: "var(--tile-gold-text)" }}
                      >
                        {formatRupiah(Number(item.totalPrice) || 0)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onMarkPaid(item)}
                        title="Tandai sudah lunas"
                        className="force-white inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: "var(--emerald-deep)",
                          color: "#FFFFFF",
                        }}
                      >
                        <Check className="w-3 h-3" />
                        Lunas
                      </button>
                    </div>
                  </li>
                ))}
                {unpaidNonLaborItems.length > 4 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenTransactions("Bon")}
                      className="text-xs font-semibold cursor-pointer"
                      style={{ color: "var(--emerald-deep)" }}
                    >
                      Lihat {unpaidNonLaborItems.length - 4} tagihan lainnya →
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* 2. Contractor Installments (Soft Mint Panel) */}
          <div
            className="p-4 space-y-2.5"
            style={{
              backgroundColor: "var(--tile-mint-bg)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-xs font-semibold leading-snug"
                  style={{ color: "var(--tile-mint-text)" }}
                >
                  Termin Tukang Borongan
                </p>
                <p
                  className="mt-0.5 text-xs font-normal leading-snug"
                  style={{ color: "var(--tile-mint-sub)" }}
                >
                  {contractorMetric.weeksRecorded > 0
                    ? `${contractorMetric.weeksRecorded} pekan dibayar • Berikutnya Pekan ke-${contractorMetric.nextWeekNo}`
                    : `Kontrak aktif • Mulai Pekan ke-${contractorMetric.nextWeekNo}`}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p
                  className="text-xs font-bold num-tabular leading-snug"
                  style={{ color: "var(--tile-mint-text)" }}
                >
                  {formatRupiah(contractorMetric.remainingAmount)}
                </p>
                <p
                  className="text-[11px] font-normal leading-snug"
                  style={{ color: "var(--tile-mint-sub)" }}
                >
                  sisa kontrak
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() =>
                  onRecordNextContractorWeek(contractorMetric.nextWeekNo)
                }
                className="force-white rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: "var(--emerald-deep)",
                  color: "#FFFFFF",
                }}
              >
                Catat Pekan ke-{contractorMetric.nextWeekNo}
              </button>
              <button
                type="button"
                onClick={onOpenLaborRecap}
                className="rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer border"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--tile-mint-border)",
                  color: "var(--text-primary)",
                }}
              >
                Lihat Rekap
              </button>
            </div>
          </div>

          {/* 3. Worker Payments (Upah Pekerja) */}
          <div
            className="p-4 space-y-2"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <p
                className="text-xs font-semibold leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                Upah Pekerja
              </p>
              {contractorMetric.unpaidLaborItems.length > 0 ? (
                <span
                  className="text-xs font-medium px-2.5 py-0.5 rounded-full num-tabular"
                  style={{
                    backgroundColor: "var(--tile-gold-bg)",
                    color: "var(--tile-gold-text)",
                    border: "1px solid var(--tile-gold-border)",
                  }}
                >
                  {contractorMetric.unpaidLaborItems.length} belum dibayar
                </span>
              ) : (
                <span
                  className="text-xs font-normal num-tabular"
                  style={{ color: "var(--text-muted)" }}
                >
                  Sisa pos tambahan{" "}
                  {formatRupiah(contractorMetric.otherLaborRemaining)}
                </span>
              )}
            </div>

            {contractorMetric.unpaidLaborItems.length > 0 ? (
              <ul className="space-y-2">
                {contractorMetric.unpaidLaborItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5"
                    style={{
                      backgroundColor: "var(--tile-gold-bg)",
                      borderLeft: "3px solid var(--amber)",
                    }}
                  >
                    <div className="min-w-0">
                      <p
                        className="text-xs font-semibold truncate leading-snug"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {item.itemName}
                      </p>
                      <p
                        className="text-xs font-normal leading-snug"
                        style={{ color: "var(--tile-gold-sub)" }}
                      >
                        {item.category} • {formatDateDMonthY(item.date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-xs font-semibold num-tabular"
                        style={{ color: "var(--tile-gold-text)" }}
                      >
                        {formatRupiah(Number(item.totalPrice) || 0)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onMarkPaid(item)}
                        className="force-white inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: "var(--emerald-deep)",
                          color: "#FFFFFF",
                        }}
                      >
                        <Check className="w-3 h-3" />
                        Lunas
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p
                className="text-xs font-normal leading-relaxed"
                style={{ color: "var(--text-muted)" }}
              >
                {contractorMetric.averageWeeklyAmount > 0
                  ? `Rata-rata upah mingguan tercatat ${formatRupiah(
                      contractorMetric.averageWeeklyAmount
                    )}/pekan${
                      contractorMetric.latestPaymentDate
                        ? ` (terakhir ${formatDateDMonthY(
                            contractorMetric.latestPaymentDate
                          )})`
                        : ""
                    }.`
                  : "Semua pembayaran pekerja saat ini lunas."}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
