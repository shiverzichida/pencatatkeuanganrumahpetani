"use client";

import React from "react";
import { FileBarChart2, Layers } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { ExpenseItem } from "@/types/expense";

const SEGMENT_COLORS = ["#237227", "#FFAA00", "#0284C7", "#E11D48", "#7C3AED", "#519A66", "#EA580C", "#0D9488", "#FFD786"];

interface SpendingPieChartProps {
  expenses: ExpenseItem[];
  onOpenBudgetBreakdown?: () => void;
  onOpenLraReport?: () => void;
}

export const SpendingPieChart: React.FC<SpendingPieChartProps> = ({
  expenses,
  onOpenBudgetBreakdown,
  onOpenLraReport,
}) => {
  const totals = expenses.reduce<Record<string, number>>((result, item) => {
    const amount = Number(item.totalPrice) || 0;
    if (amount > 0) result[item.category || "Tanpa kategori"] = (result[item.category || "Tanpa kategori"] || 0) + amount;
    return result;
  }, {});
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((sum, [, amount]) => sum + amount, 0);
  const slices = rows.map(([category, amount], index) => {
    const start = (rows.slice(0, index).reduce((sum, [, value]) => sum + value, 0) / total) * 100;
    const end = start + (amount / total) * 100;
    return { category, amount, color: SEGMENT_COLORS[index % SEGMENT_COLORS.length], start, end };
  });
  const background = total > 0
    ? `conic-gradient(${slices.map((slice) => `${slice.color} ${slice.start}% ${slice.end}%`).join(", ")})`
    : "conic-gradient(#64748b 0% 100%)";

  return (
    <section
      className="dash-card rounded-2xl p-4 sm:p-5"
      aria-labelledby="spending-chart-title"
    >
      <div className="mb-3.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3
            id="spending-chart-title"
            className="text-sm font-semibold tracking-[-0.01em] leading-snug"
            style={{ color: "var(--text-primary)" }}
          >
            Komposisi Pengeluaran
          </h3>
          <p
            className="text-xs font-normal mt-0.5 leading-snug"
            style={{ color: "var(--text-muted)" }}
          >
            Proporsi biaya proyek berdasarkan kategori
          </p>
        </div>
        {(onOpenBudgetBreakdown || onOpenLraReport) && (
          <div className="flex flex-col items-stretch gap-1.5 shrink-0">
            {onOpenBudgetBreakdown && (
              <button
                type="button"
                onClick={onOpenBudgetBreakdown}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: "var(--tile-mint-bg)",
                  color: "var(--tile-mint-text)",
                }}
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>Rincian RAB</span>
              </button>
            )}
            {onOpenLraReport && (
              <button
                type="button"
                onClick={onOpenLraReport}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: "var(--tile-sky-bg)",
                  color: "var(--tile-sky-text)",
                }}
              >
                <FileBarChart2 className="h-3.5 w-3.5 shrink-0" />
                <span>Rincian LRA</span>
              </button>
            )}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <p
          className="rounded-xl border border-dashed p-5 text-center text-xs"
          style={{
            borderColor: "var(--border-strong)",
            color: "var(--text-muted)",
          }}
        >
          Belum ada transaksi untuk ditampilkan. Catat pengeluaran agar diagram terisi.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-[164px_1fr] items-center gap-4">
          <div
            className="mx-auto grid h-40 w-40 place-items-center rounded-full shrink-0"
            role="img"
            aria-label={`Diagram lingkaran pengeluaran, total ${formatRupiah(total)}`}
            style={{ background }}
          >
            <div
              className="grid h-28 w-28 content-center rounded-full text-center px-2 shadow-sm"
              style={{ backgroundColor: "var(--bg-surface)" }}
            >
              <span
                className="text-[10.5px] font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                Total Biaya
              </span>
              <strong
                className="text-[11px] font-bold num-tabular leading-tight mt-0.5 break-words"
                style={{ color: "var(--text-primary)" }}
              >
                {formatRupiah(total)}
              </strong>
            </div>
          </div>

          <ul
            className="space-y-2 min-w-0"
            aria-label="Rincian pengeluaran per kategori"
          >
            {slices.slice(0, 6).map((slice) => (
              <li
                key={slice.category}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span
                  className="flex min-w-0 items-center gap-2"
                  style={{ color: "var(--text-primary)" }}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium">{slice.category}</span>
                </span>
                <span className="shrink-0 text-right num-tabular flex items-center gap-1.5">
                  <strong
                    className="font-semibold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {formatRupiah(slice.amount)}
                  </strong>
                  <span
                    className="font-medium w-8 text-right"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {Math.round((slice.amount / total) * 100)}%
                  </span>
                </span>
              </li>
            ))}
            {slices.length > 6 && (
              <li
                className="text-[11px] font-medium pt-0.5"
                style={{ color: "var(--text-muted)" }}
              >
                +{slices.length - 6} kategori lainnya
              </li>
            )}
          </ul>
        </div>
      )}
    </section>
  );
};
