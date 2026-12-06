"use client";

import React from "react";
import { Calculator, ClipboardList, Plus, Printer } from "lucide-react";
import { ExpenseItem } from "@/types/expense";
import {
  CONTRACTOR_CATEGORY,
  OTHER_LABOR_CATEGORY,
  ProjectFinancialMetrics,
  sortExpensesNewestFirst,
} from "@/lib/projectMetrics";
import { formatDateDMonthY, formatRupiah } from "@/lib/utils";

export type ProjectSubTab = "work-summary" | "workforce";

interface ProjectSectionProps {
  activeSubTab: ProjectSubTab;
  onChangeSubTab: (tab: ProjectSubTab) => void;
  expenses: ExpenseItem[];
  metrics: ProjectFinancialMetrics;
  onOpenLaborRecap: () => void;
  onOpenCalculator: () => void;
  onRecordNextContractorWeek: (nextWeekNo: number) => void;
  onPrintLaborReceipt: (item: ExpenseItem) => void;
}

export const ProjectSection: React.FC<ProjectSectionProps> = ({
  activeSubTab,
  onChangeSubTab,
  expenses,
  metrics,
  onOpenLaborRecap,
  onOpenCalculator,
  onRecordNextContractorWeek,
  onPrintLaborReceipt,
}) => {
  const {
    approvedBudget,
    pessimisticBudget,
    actualConstructionCost,
    categoryMetrics,
    contractorMetric,
  } = metrics;

  const contractorExpenses = sortExpensesNewestFirst(
    expenses.filter((e) => e.category === CONTRACTOR_CATEGORY)
  );
  const otherLaborExpenses = sortExpensesNewestFirst(
    expenses.filter((e) => e.category === OTHER_LABOR_CATEGORY)
  );

  const tabs: { id: ProjectSubTab; label: string }[] = [
    { id: "work-summary", label: "Ringkasan Pekerjaan" },
    { id: "workforce", label: "Tenaga Kerja" },
  ];

  return (
    <div className="space-y-4">
      {/* Sub-section Switcher */}
      <div
        className="dash-card p-1 rounded-2xl grid grid-cols-2 gap-1"
        role="tablist"
        aria-label="Submenu Proyek"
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
              className={`py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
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

      {/* 1. Ringkasan Pekerjaan (Project info & Construction Work Recap) */}
      {activeSubTab === "work-summary" && (
        <div className="space-y-4">
          {/* Compact Project Info Card (relocated from old Home banner, 100% dynamic targets) */}
          <section className="dash-card rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: "var(--mint-soft)",
                    color: "var(--mint-text)",
                  }}
                >
                  RAB 2 Lantai
                </span>
                <h2
                  className="mt-1.5 text-base font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Bangun Rumah Nahel
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  Jl. Petani Gg. Ibrahim, Pontianak • Pondasi 1 Lt (37,5 m²) + 2 Lt (80 m²)
                </p>
              </div>
            </div>

            <div
              className="pt-3 border-t grid grid-cols-2 sm:grid-cols-3 gap-3"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div>
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Anggaran RAB
                </p>
                <p
                  className="mt-0.5 text-sm font-bold num-tabular"
                  style={{ color: "var(--text-primary)" }}
                >
                  {formatRupiah(approvedBudget)}
                </p>
              </div>
              <div>
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Batas Pesimis
                </p>
                <p
                  className="mt-0.5 text-sm font-bold num-tabular"
                  style={{ color: "var(--orange-text)" }}
                >
                  {formatRupiah(pessimisticBudget)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Kontrak Tukang Borongan
                </p>
                <p
                  className="mt-0.5 text-sm font-bold num-tabular"
                  style={{ color: "var(--mint-text)" }}
                >
                  {formatRupiah(contractorMetric.contractValue)}
                </p>
              </div>
            </div>
          </section>

          {/* Construction Work Recap per Work Scope */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h3
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Rekap Pekerjaan Konstruksi
              </h3>
              <span className="text-xs num-tabular" style={{ color: "var(--text-muted)" }}>
                Total {formatRupiah(actualConstructionCost)}
              </span>
            </div>

            <div className="dash-card rounded-2xl p-4 space-y-3.5">
              {categoryMetrics.map((cat) => {
                const barPct = Math.min(Math.max(cat.utilizationPercent, 0), 100);
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <p
                          className="text-xs font-semibold truncate"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {cat.category}
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {cat.transactionCount} catatan • {cat.utilizationPercent}% realisasi
                        </p>
                      </div>
                      <div className="text-right shrink-0 num-tabular">
                        <p
                          className="text-xs font-semibold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {formatRupiah(cat.actualCost)}
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          dari {formatRupiah(cat.approvedBudget)}
                        </p>
                      </div>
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
                  </div>
                );
              })}
            </div>
          </section>

          {/* Material Calculator Tool */}
          <section className="dash-card rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--sage-soft)",
                  color: "var(--sage)",
                }}
              >
                <Calculator className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-xs sm:text-sm font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Kalkulator Material
                </p>
                <p
                  className="text-[11px] truncate"
                  style={{ color: "var(--text-muted)" }}
                >
                  Hitung cepat kebutuhan bahan bangunan &amp; masukkan ke pengeluaran
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenCalculator}
              className="shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: "var(--mint-soft)",
                color: "var(--mint-text)",
              }}
            >
              Buka
            </button>
          </section>
        </div>
      )}

      {/* 2. Tenaga Kerja (Weekly Contractor Recap & Workforce) */}
      {activeSubTab === "workforce" && (
        <div className="space-y-4">
          {/* Contractor Contract Card (Deep Emerald Focal Card) */}
          <section className="dash-hero-emerald rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--hero-subtext)" }}
                >
                  Kontrak Jasa Tukang Borongan
                </p>
                <h2
                  className="force-white mt-1 text-2xl sm:text-3xl font-bold tracking-[-0.02em] num-tabular leading-tight"
                  style={{ color: "#FFFFFF" }}
                >
                  {formatRupiah(contractorMetric.paidAmount)}
                </h2>
                <p
                  className="mt-0.5 text-xs num-tabular"
                  style={{ color: "var(--hero-subtext)" }}
                >
                  Terbayar dari {formatRupiah(contractorMetric.contractValue)} (
                  {contractorMetric.utilizationPercent}%)
                </p>
              </div>
              <span
                className="force-white rounded-full px-2.5 py-1 text-xs font-bold shrink-0"
                style={{
                  backgroundColor: "var(--hero-pill-bg)",
                  border: "1px solid var(--hero-pill-border)",
                  color: "#FFFFFF",
                }}
              >
                {contractorMetric.weeksRecorded} pekan
              </span>
            </div>

            <div
              className="h-2.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: "var(--hero-track)" }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(contractorMetric.utilizationPercent, 100)}%`,
                  backgroundColor: "var(--hero-bar-mint)",
                }}
              />
            </div>

            <div
              className="pt-3 border-t flex items-center justify-between text-xs num-tabular"
              style={{ borderColor: "var(--hero-divider)" }}
            >
              <span style={{ color: "var(--hero-subtext)" }}>Sisa Kontrak</span>
              <span
                className="force-white font-semibold"
                style={{ color: "#FFFFFF" }}
              >
                {formatRupiah(contractorMetric.remainingAmount)}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenLaborRecap}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#087F5B",
                }}
              >
                <ClipboardList className="w-4 h-4" />
                Rekap Mingguan Tukang (KJ)
              </button>
              <button
                type="button"
                onClick={() =>
                  onRecordNextContractorWeek(contractorMetric.nextWeekNo)
                }
                className="force-charcoal inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: "#E9A23B",
                  color: "#26332E",
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Pekan ke-{contractorMetric.nextWeekNo}
              </button>
            </div>
          </section>

          {/* Recorded Weekly Payments */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h3
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Riwayat Upah Borongan
              </h3>
              <button
                type="button"
                onClick={onOpenLaborRecap}
                className="text-xs font-semibold cursor-pointer"
                style={{ color: "var(--mint-text)" }}
              >
                Tabel Lengkap &amp; PNG →
              </button>
            </div>

            <div className="dash-card rounded-2xl overflow-hidden">
              {contractorExpenses.length === 0 ? (
                <div className="p-5 text-center space-y-2">
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Belum ada catatan pembayaran upah tukang borongan.
                  </p>
                </div>
              ) : (
                <ul
                  className="divide-y"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  {contractorExpenses.map((item) => (
                    <li
                      key={item.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-xs sm:text-sm font-semibold truncate"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {item.laborDetails?.weekNo
                            ? `Pekan ke-${item.laborDetails.weekNo} — `
                            : ""}
                          {item.itemName}
                        </p>
                        <p
                          className="mt-0.5 text-[11px] truncate"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {formatDateDMonthY(item.date)}
                          {item.qty ? ` • ${item.qty} ${item.unit || "pekerja"}` : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="text-xs sm:text-sm font-semibold num-tabular"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {formatRupiah(Number(item.totalPrice) || 0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onPrintLaborReceipt(item)}
                          title="Cetak Kuitansi KJ"
                          className="p-1.5 rounded-lg cursor-pointer"
                          style={{
                            backgroundColor: "var(--bg-subtle)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Other Worker / Daily Labor Summary */}
          <section className="dash-card rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Jasa Tukang Lainnya
              </p>
              <span
                className="text-xs font-bold num-tabular"
                style={{ color: "var(--text-primary)" }}
              >
                {formatRupiah(contractorMetric.otherLaborSpent)} /{" "}
                {formatRupiah(contractorMetric.otherLaborBudget)}
              </span>
            </div>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              {otherLaborExpenses.length > 0
                ? `${otherLaborExpenses.length} transaksi tercatat • Sisa alokasi ${formatRupiah(
                    contractorMetric.otherLaborRemaining
                  )}`
                : `Belum ada pengeluaran jasa tukang tambahan • Alokasi tersedia ${formatRupiah(
                    contractorMetric.otherLaborBudget
                  )}`}
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
