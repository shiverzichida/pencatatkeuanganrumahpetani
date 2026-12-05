"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Printer, X } from "lucide-react";
import { ProjectFinancialMetrics } from "@/lib/projectMetrics";
import {
  ProjectFinancialRecapPngPayload,
  exportProjectRecapPng,
  renderProjectRecapPngDataUrl,
} from "@/lib/pngExporter";

interface ProjectRecapPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  metrics: ProjectFinancialMetrics;
  totalTransactions: number;
}

export const ProjectRecapPrintModal: React.FC<ProjectRecapPrintModalProps> = ({
  isOpen,
  onClose,
  metrics,
  totalTransactions,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const payload = useMemo<ProjectFinancialRecapPngPayload>(
    () => ({
      actualConstructionCost: metrics.actualConstructionCost,
      approvedBudget: metrics.approvedBudget,
      pessimisticBudget: metrics.pessimisticBudget,
      remainingBudget: metrics.remainingBudget,
      utilizationPercent: metrics.utilizationPercent,
      totalIncome: metrics.totalIncome,
      availableCashBalance: metrics.availableCashBalance,
      outstandingUnpaidTotal: metrics.outstandingUnpaidTotal,
      unpaidCount: metrics.unpaidItems.length,
      totalTransactions,
      categories: metrics.categoryMetrics.map((cat) => ({
        category: cat.category,
        transactionCount: cat.transactionCount,
        approvedBudget: cat.approvedBudget,
        actualCost: cat.actualCost,
        remaining: cat.remaining,
        utilizationPercent: cat.utilizationPercent,
      })),
    }),
    [metrics, totalTransactions]
  );

  const previewUrl = useMemo(() => {
    if (!isOpen || typeof document === "undefined") return null;
    try {
      return renderProjectRecapPngDataUrl(payload);
    } catch {
      return null;
    }
  }, [isOpen, payload]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownloadPng = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError(null);
    try {
      await exportProjectRecapPng(payload);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Gagal mengunduh lembar rekapitulasi PNG."
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    if (!previewUrl) return;
    const printFrame = document.createElement("iframe");
    printFrame.style.position = "fixed";
    printFrame.style.right = "0";
    printFrame.style.bottom = "0";
    printFrame.style.width = "0";
    printFrame.style.height = "0";
    printFrame.style.border = "none";
    document.body.appendChild(printFrame);

    const frameDoc = printFrame.contentWindow?.document;
    if (!frameDoc) return;

    frameDoc.open();
    frameDoc.write(`<!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <title>Lembar Rekapitulasi Keuangan - Bangun Rumah Nahel</title>
          <style>
            @page { size: A4 portrait; margin: 10mm; }
            body { margin: 0; padding: 0; background: #fff; text-align: center; }
            img { width: 100%; max-width: 100%; height: auto; display: block; margin: 0 auto; }
          </style>
        </head>
        <body>
          <img src="${previewUrl}" alt="Lembar Rekapitulasi Keuangan Proyek" />
        </body>
      </html>`);
    frameDoc.close();

    setTimeout(() => {
      printFrame.contentWindow?.focus();
      printFrame.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(printFrame)) {
          document.body.removeChild(printFrame);
        }
      }, 2000);
    }, 300);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cetak dan Download PNG Lembar Rekapitulasi Keuangan"
      onClick={onClose}
    >
      <div
        className="dash-card w-full sm:max-w-3xl max-h-[92dvh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-4 py-3.5 border-b flex items-center justify-between gap-2 shrink-0"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="min-w-0">
            <h3
              className="text-sm font-bold truncate"
              style={{ color: "var(--text-primary)" }}
            >
              Lembar Rekapitulasi Keuangan Proyek
            </h3>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Unduh langsung sebagai gambar PNG atau cetak A4 / PDF
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau rekapitulasi"
            className="p-2 rounded-xl cursor-pointer shrink-0"
            style={{
              backgroundColor: "var(--bg-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview Image */}
        <div
          className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3"
          style={{ backgroundColor: "var(--bg-subtle)" }}
        >
          {exportError && (
            <div
              className="rounded-xl p-3 text-xs font-semibold"
              style={{
                backgroundColor: "var(--danger-soft)",
                color: "var(--danger-text)",
              }}
            >
              {exportError}
            </div>
          )}

          {previewUrl ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Pratinjau Lembar Rekapitulasi Keuangan dan Anggaran Proyek"
                className="w-full h-auto block"
              />
            </div>
          ) : (
            <p className="text-xs text-center py-8" style={{ color: "var(--text-muted)" }}>
              Menyiapkan pratinjau lembar rekapitulasi...
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div
          className="px-4 py-3.5 border-t flex flex-wrap items-center justify-end gap-2 shrink-0"
          style={{
            borderColor: "var(--border-subtle)",
            paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!previewUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer border disabled:opacity-50"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isExporting}
            className="force-white inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: "var(--mint)",
              color: "#ffffff",
            }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? "Mengunduh..." : "Download PNG"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
