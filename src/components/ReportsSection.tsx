"use client";

import React, { useState } from "react";
import { Layers, ClipboardList, Download } from "lucide-react";
import { ExpenseItem } from "@/types/expense";
import { SpendingPieChart } from "@/components/SpendingPieChart";
import { ProjectRecapPrintModal } from "@/components/ProjectRecapPrintModal";
import { ProjectFinancialMetrics } from "@/lib/projectMetrics";
import { formatRupiah } from "@/lib/utils";

interface ReportsSectionProps {
  expenses: ExpenseItem[];
  metrics: ProjectFinancialMetrics;
  onOpenBudgetBreakdown: () => void;
  onOpenLaborRecap: () => void;
}

export const ReportsSection: React.FC<ReportsSectionProps> = ({
  expenses,
  metrics,
  onOpenBudgetBreakdown,
  onOpenLaborRecap,
}) => {
  const [isRecapPrintOpen, setIsRecapPrintOpen] = useState(false);

  const {
    actualConstructionCost,
    approvedBudget,
    pessimisticBudget,
    remainingBudget,
    totalIncome,
    availableCashBalance,
    outstandingUnpaidTotal,
    categoryMetrics,
  } = metrics;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            className="text-base font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Laporan Keuangan Proyek
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Analisis anggaran RAB, arus kas, dan realisasi biaya konstruksi
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsRecapPrintOpen(true)}
          className="force-white shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: "var(--mint)",
            color: "#ffffff",
          }}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Cetak / PNG</span>
        </button>
      </div>

      {/* Key Totals Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div
          className="dash-card rounded-2xl p-3.5"
          style={{ borderTopWidth: "3px", borderTopColor: "var(--emerald-fresh)" }}
        >
          <p className="text-xs font-medium leading-snug" style={{ color: "var(--text-secondary)" }}>
            Total Pemasukan
          </p>
          <p
            className="mt-1 text-sm sm:text-base font-bold tracking-[-0.015em] num-tabular leading-snug"
            style={{ color: "var(--emerald-deep)" }}
          >
            {formatRupiah(totalIncome)}
          </p>
        </div>
        <div
          className="dash-card rounded-2xl p-3.5"
          style={{ borderTopWidth: "3px", borderTopColor: "var(--emerald-deep)" }}
        >
          <p className="text-xs font-medium leading-snug" style={{ color: "var(--text-secondary)" }}>
            Total Biaya Konstruksi
          </p>
          <p
            className="mt-1 text-sm sm:text-base font-bold tracking-[-0.015em] num-tabular leading-snug"
            style={{ color: "var(--text-primary)" }}
          >
            {formatRupiah(actualConstructionCost)}
          </p>
        </div>
        <div
          className="dash-card rounded-2xl p-3.5"
          style={{
            borderTopWidth: "3px",
            borderTopColor:
              availableCashBalance >= 0 ? "var(--emerald-fresh)" : "var(--danger)",
          }}
        >
          <p className="text-xs font-medium leading-snug" style={{ color: "var(--text-secondary)" }}>
            Saldo Kas Proyek
          </p>
          <p
            className="mt-1 text-sm sm:text-base font-bold tracking-[-0.015em] num-tabular leading-snug"
            style={{
              color:
                availableCashBalance >= 0
                  ? "var(--emerald-deep)"
                  : "var(--danger-text)",
            }}
          >
            {formatRupiah(availableCashBalance)}
          </p>
        </div>
        <div
          className="dash-card rounded-2xl p-3.5"
          style={{
            borderTopWidth: "3px",
            borderTopColor:
              outstandingUnpaidTotal > 0 ? "var(--amber)" : "var(--border-strong)",
          }}
        >
          <p className="text-xs font-medium leading-snug" style={{ color: "var(--text-secondary)" }}>
            Kewajiban Belum Dibayar
          </p>
          <p
            className="mt-1 text-sm sm:text-base font-bold tracking-[-0.015em] num-tabular leading-snug"
            style={{
              color:
                outstandingUnpaidTotal > 0
                  ? "var(--amber-text)"
                  : "var(--text-primary)",
            }}
          >
            {formatRupiah(outstandingUnpaidTotal)}
          </p>
        </div>
      </div>

      {/* Spending Composition Chart (reused component) */}
      <SpendingPieChart
        expenses={expenses}
        onOpenBudgetBreakdown={onOpenBudgetBreakdown}
      />

      {/* Full Budget vs Actual Table */}
      <section className="dash-card rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3
              className="text-sm font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Realisasi vs Anggaran per Kategori
            </h3>
            <p className="text-[11px] num-tabular" style={{ color: "var(--text-muted)" }}>
              RAB {formatRupiah(approvedBudget)} • Pesimis {formatRupiah(pessimisticBudget)}
            </p>
          </div>
          <span
            className="text-xs font-bold num-tabular"
            style={{
              color:
                remainingBudget >= 0 ? "var(--mint-text)" : "var(--danger-text)",
            }}
          >
            {remainingBudget >= 0
              ? `Sisa ${formatRupiah(remainingBudget)}`
              : `Lebih ${formatRupiah(Math.abs(remainingBudget))}`}
          </span>
        </div>

        <div className="space-y-3 pt-1">
          {categoryMetrics.map((cat) => {
            const barPct = Math.min(Math.max(cat.utilizationPercent, 0), 100);
            return (
              <div key={cat.category} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="text-xs font-semibold truncate"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {cat.category}
                  </span>
                  <span
                    className="text-xs font-semibold num-tabular shrink-0"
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
                    className="h-full rounded-full"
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
                  className="flex items-center justify-between text-[11px] num-tabular"
                  style={{ color: "var(--text-muted)" }}
                >
                  <span>
                    {cat.utilizationPercent}% • RAB {formatRupiah(cat.approvedBudget)}
                  </span>
                  <span
                    style={{
                      color: cat.isOverBudget
                        ? "var(--danger-text)"
                        : "var(--text-secondary)",
                    }}
                  >
                    {cat.remaining >= 0
                      ? `Sisa ${formatRupiah(cat.remaining)}`
                      : `Lebih ${formatRupiah(Math.abs(cat.remaining))}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Report Export Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setIsRecapPrintOpen(true)}
          className="dash-card rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer"
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--mint-soft)",
              color: "var(--mint-text)",
            }}
          >
            <Download className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p
              className="text-xs font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Lembar Rekapitulasi Keuangan (PNG / Cetak)
            </p>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Unduh gambar PNG atau cetak A4 / PDF
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenLaborRecap}
          className="dash-card rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer"
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--orange-soft)",
              color: "var(--orange-text)",
            }}
          >
            <ClipboardList className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p
              className="text-xs font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Rekap Upah Mingguan (PNG / Cetak)
            </p>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Ekspor tabel &amp; kuitansi tukang
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenBudgetBreakdown}
          className="dash-card rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer sm:col-span-2"
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--sage-soft)",
              color: "var(--sage)",
            }}
          >
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p
              className="text-xs font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Rincian Budget Lengkap
            </p>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Tampilan detail setiap pos RAB
            </p>
          </div>
        </button>
      </div>

      <ProjectRecapPrintModal
        isOpen={isRecapPrintOpen}
        onClose={() => setIsRecapPrintOpen(false)}
        metrics={metrics}
        totalTransactions={expenses.length}
      />
    </div>
  );
};
