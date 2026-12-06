"use client";

import React, { useMemo, useState } from "react";
import { ChevronRight, Check, Search, Download, ClipboardList } from "lucide-react";
import { ExpenseItem } from "@/types/expense";
import { SpendingPieChart } from "@/components/SpendingPieChart";
import { ProjectFinancialMetrics } from "@/lib/projectMetrics";
import { isInternalTransferExpense } from "@/lib/transactionMeta";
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

  const isOverBudget = approvedBudget > 0 && actualConstructionCost > approvedBudget;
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
      {/* A. Project Financial Summary — Primary Focal Point (Deep Emerald) */}
      <section
        aria-label="Ringkasan Keuangan Proyek"
        className="dash-hero-emerald rounded-2xl p-4 sm:p-5"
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
              className="force-white mt-1 text-[1.875rem] sm:text-[2.125rem] font-bold tracking-[-0.02em] num-tabular leading-[1.15]"
              style={{ color: "#FFFFFF" }}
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
                : "force-white"
            }`}
            style={{
              backgroundColor: isOverBudget
                ? "#DC2626"
                : isNearLimit
                ? "#FFAA00"
                : "var(--hero-pill-bg)",
              color: isNearLimit ? "#18291B" : "#FFFFFF",
              border:
                isOverBudget || isNearLimit
                  ? "1px solid transparent"
                  : "1px solid var(--hero-pill-border)",
            }}
          >
            {formattedUtilization} terpakai
          </span>
        </div>

        {/* Mint Progress Indicator */}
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
                  ? "#FCA5A5"
                  : isNearLimit
                  ? "#FFAA00"
                  : "var(--hero-bar-mint)",
              }}
            />
          </div>
        </div>

        {/* Approved & Remaining Budget */}
        <div
          className="mt-4 pt-3.5 grid grid-cols-2 gap-3 border-t"
          style={{ borderColor: "var(--hero-divider)" }}
        >
          <div className="min-w-0">
            <p
              className="text-xs font-normal leading-snug"
              style={{ color: "var(--hero-subtext)" }}
            >
              Anggaran Disetujui
            </p>
            <p
              className="force-white mt-0.5 text-sm sm:text-base font-semibold num-tabular truncate leading-snug"
              style={{ color: "#FFFFFF" }}
            >
              {formatRupiah(approvedBudget)}
            </p>
          </div>

          <div className="min-w-0 text-right">
            <p
              className="text-xs font-normal leading-snug"
              style={{ color: "var(--hero-subtext)" }}
            >
              {remainingBudget >= 0 ? "Sisa Anggaran" : "Melebihi Anggaran"}
            </p>
            <p
              className={`mt-0.5 text-sm sm:text-base font-semibold num-tabular truncate leading-snug ${
                remainingBudget >= 0 ? "force-white" : ""
              }`}
              style={{
                color: remainingBudget >= 0 ? "#FFFFFF" : "#FFD786",
              }}
            >
              {formatRupiah(Math.abs(remainingBudget))}
            </p>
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
                isOverPessimistic || isOverBudget ? "#FEF2F2" : "#FFD786",
              color: isOverPessimistic || isOverBudget ? "#B91C1C" : "#18291B",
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

      {/* B. Secondary Financial Cards (Lighter & Visually Distinct) */}
      <section
        aria-label="Ringkasan Kas dan Kewajiban"
        className="grid grid-cols-2 gap-3"
      >
        <button
          type="button"
          onClick={onOpenCashAccounts}
          className="dash-card rounded-2xl p-3.5 sm:p-4 text-left transition-colors active:opacity-85 cursor-pointer relative overflow-hidden"
          style={{
            borderTopWidth: "3px",
            borderTopColor:
              availableCashBalance >= 0 ? "var(--emerald-fresh)" : "var(--danger)",
          }}
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className="text-xs font-medium leading-snug"
              style={{ color: "var(--text-secondary)" }}
            >
              Saldo Kas Proyek
            </span>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </div>
          <p
            className="mt-1.5 text-base sm:text-lg font-bold tracking-[-0.015em] num-tabular truncate leading-snug"
            style={{
              color:
                availableCashBalance >= 0
                  ? "var(--emerald-deep)"
                  : "var(--danger-text)",
            }}
          >
            {formatRupiah(availableCashBalance)}
          </p>
          <p
            className="mt-1 text-xs font-normal num-tabular truncate leading-snug"
            style={{ color: "var(--text-muted)" }}
          >
            Masuk {formatRupiah(totalIncome)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenTransactions(unpaidItems.length > 0 ? "Bon" : "ALL")}
          className="dash-card rounded-2xl p-3.5 sm:p-4 text-left transition-colors active:opacity-85 cursor-pointer relative overflow-hidden"
          style={{
            borderTopWidth: "3px",
            borderTopColor:
              outstandingUnpaidTotal > 0 ? "var(--amber)" : "var(--border-strong)",
          }}
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className="text-xs font-medium leading-snug"
              style={{ color: "var(--text-secondary)" }}
            >
              Belum Dibayar
            </span>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </div>
          <p
            className="mt-1.5 text-base sm:text-lg font-bold tracking-[-0.015em] num-tabular truncate leading-snug"
            style={{
              color:
                outstandingUnpaidTotal > 0
                  ? "var(--amber-text)"
                  : "var(--text-primary)",
            }}
          >
            {formatRupiah(outstandingUnpaidTotal)}
          </p>
          <p
            className="mt-1 text-xs font-medium truncate leading-snug"
            style={{
              color:
                unpaidItems.length > 0
                  ? "var(--amber-text)"
                  : "var(--emerald-text)",
            }}
          >
            {unpaidItems.length > 0
              ? `${unpaidItems.length} tagihan aktif`
              : "Semua lunas"}
          </p>
        </button>
      </section>

      {/* C. Laporan & Visualisasi Cepat (Merged from Laporan) */}
      <section aria-label="Laporan dan Komposisi Biaya" className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenProjectRecapPrint}
            className="dash-card rounded-2xl p-2.5 sm:p-3 flex items-center gap-2 text-left transition-colors active:opacity-85 cursor-pointer"
          >
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--emerald-soft)",
                color: "var(--emerald-text)",
              }}
            >
              <Download className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-semibold truncate leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                Rekap Proyek
              </p>
              <p
                className="text-[11px] font-normal truncate leading-snug"
                style={{ color: "var(--text-muted)" }}
              >
                PNG &amp; PDF
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenLaborRecap}
            className="dash-card rounded-2xl p-2.5 sm:p-3 flex items-center gap-2 text-left transition-colors active:opacity-85 cursor-pointer"
          >
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--amber-soft)",
                color: "var(--amber-text)",
              }}
            >
              <ClipboardList className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-semibold truncate leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                Rekap Tukang
              </p>
              <p
                className="text-[11px] font-normal truncate leading-snug"
                style={{ color: "var(--text-muted)" }}
              >
                Kuitansi KJ
              </p>
            </div>
          </button>
        </div>

        <SpendingPieChart
          expenses={projectExpenses}
          onOpenBudgetBreakdown={onOpenBudgetBreakdown}
        />
      </section>

      {/* D. Recent Transactions (Latest 5) */}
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
            <ul className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
              {recentTransactions.map((item) => {
                const isBon = item.paymentStatus === "Bon / Tempo";
                return (
                  <li key={item.id} style={{ borderColor: "var(--border-subtle)" }}>
                    <button
                      type="button"
                      onClick={() => onSelectTransaction(item)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors active:opacity-75 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-[13px] font-semibold truncate leading-snug"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {item.itemName || "Pengeluaran"}
                        </p>
                        <div
                          className="mt-0.5 text-xs font-normal flex items-center gap-1 min-w-0 leading-snug"
                          style={{ color: "var(--text-muted)" }}
                        >
                          <span className="truncate">
                            {item.category || "Tanpa Kategori"}
                          </span>
                          <span aria-hidden="true" className="shrink-0">
                            •
                          </span>
                          <span className="shrink-0 num-tabular">
                            {formatDateDMonthY(item.date)}
                          </span>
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
                          className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-none"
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

      {/* E. Budget by Category (Realisasi vs Anggaran) */}
      <section aria-labelledby="home-budget-category-title" className="space-y-2.5">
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
              RAB {formatRupiah(approvedBudget)} • Pesimis {formatRupiah(pessimisticBudget)}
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
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className="text-xs font-semibold truncate leading-snug"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {cat.category}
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
                            : "var(--emerald-fresh)",
                        }}
                      />
                    </div>

                    <div
                      className="flex items-center justify-between text-xs font-normal num-tabular leading-snug"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <span>
                        {cat.utilizationPercent}% • RAB {formatRupiah(cat.approvedBudget)}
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
                backgroundColor: "var(--bg-sage)",
                borderColor: "var(--border-subtle)",
                color: "var(--emerald-text)",
              }}
            >
              {showAllCategories
                ? "Tampilkan lebih ringkas"
                : `Tampilkan semua (${categoryMetrics.length} kategori)`}
            </button>
          )}
        </div>
      </section>

      {/* E. Upcoming Payments */}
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
                  className="text-xs font-medium px-2.5 py-0.5 rounded-full num-tabular"
                  style={{
                    backgroundColor: "var(--amber-soft)",
                    color: "var(--amber-text)",
                    border: "1px solid var(--amber-border)",
                  }}
                >
                  {unpaidNonLaborItems.length} belum lunas
                </span>
              )}
            </div>

            {unpaidNonLaborItems.length === 0 ? (
              <p className="text-xs font-normal" style={{ color: "var(--text-muted)" }}>
                Tidak ada tagihan material yang belum dibayar.
              </p>
            ) : (
              <ul className="space-y-2">
                {unpaidNonLaborItems.slice(0, 4).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5"
                    style={{
                      backgroundColor: "var(--amber-soft)",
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
                        style={{ color: "var(--text-secondary)" }}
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
                        style={{ color: "var(--amber-text)" }}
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

          {/* 2. Contractor Installments (Sage Mist subtle panel) */}
          <div
            className="p-4 space-y-2.5"
            style={{
              backgroundColor: "var(--bg-sage)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-xs font-semibold leading-snug"
                  style={{ color: "var(--text-primary)" }}
                >
                  Termin Tukang Borongan
                </p>
                <p
                  className="mt-0.5 text-xs font-normal leading-snug"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {contractorMetric.weeksRecorded > 0
                    ? `${contractorMetric.weeksRecorded} pekan dibayar • Berikutnya Pekan ke-${contractorMetric.nextWeekNo}`
                    : `Kontrak aktif • Mulai Pekan ke-${contractorMetric.nextWeekNo}`}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p
                  className="text-xs font-semibold num-tabular leading-snug"
                  style={{ color: "var(--text-primary)" }}
                >
                  {formatRupiah(contractorMetric.remainingAmount)}
                </p>
                <p
                  className="text-[11px] font-normal leading-snug"
                  style={{ color: "var(--text-secondary)" }}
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
                  borderColor: "var(--border-strong)",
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
                    backgroundColor: "var(--amber-soft)",
                    color: "var(--amber-text)",
                    border: "1px solid var(--amber-border)",
                  }}
                >
                  {contractorMetric.unpaidLaborItems.length} belum dibayar
                </span>
              ) : (
                <span
                  className="text-xs font-normal num-tabular"
                  style={{ color: "var(--text-muted)" }}
                >
                  Sisa pos tambahan {formatRupiah(contractorMetric.otherLaborRemaining)}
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
                      backgroundColor: "var(--amber-soft)",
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
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {item.category} • {formatDateDMonthY(item.date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-xs font-semibold num-tabular"
                        style={{ color: "var(--amber-text)" }}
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
              <p className="text-xs font-normal leading-relaxed" style={{ color: "var(--text-muted)" }}>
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
