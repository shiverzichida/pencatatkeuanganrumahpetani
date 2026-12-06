"use client";

import React, { useEffect } from "react";
import { ArrowDownLeft, ArrowUpRight, X } from "lucide-react";

interface QuickActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAddExpense: () => void;
  onAddIncome: () => void;
}

export const QuickActionSheet: React.FC<QuickActionSheetProps> = ({
  isOpen,
  onClose,
  onAddExpense,
  onAddIncome,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Catat Transaksi"
      onClick={onClose}
    >
      <div
        className="dash-card w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-xl"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div
            className="w-10 h-1 rounded-full"
            style={{ backgroundColor: "var(--border-strong)" }}
          />
        </div>

        {/* Header */}
        <div
          className="px-5 py-3.5 flex items-center justify-between border-b"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <h3
            className="text-sm font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            Catat Transaksi
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup aksi cepat"
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddExpense();
            }}
            className="rounded-2xl p-4 text-left transition-colors active:opacity-85 cursor-pointer border flex sm:flex-col items-center sm:items-start gap-3.5 sm:gap-2.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              borderLeftWidth: "4px",
              borderLeftColor: "var(--emerald-deep)",
            }}
          >
            <div
              className="force-white w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--emerald-deep)",
                color: "#FFFFFF",
              }}
            >
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p
                className="text-sm font-semibold leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                Catat Pengeluaran
              </p>
              <p
                className="mt-0.5 text-xs font-normal leading-snug"
                style={{ color: "var(--text-muted)" }}
              >
                Material, upah tukang, konsumsi, alat, dll.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onAddIncome();
            }}
            className="rounded-2xl p-4 text-left transition-colors active:opacity-85 cursor-pointer border flex sm:flex-col items-center sm:items-start gap-3.5 sm:gap-2.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              borderLeftWidth: "4px",
              borderLeftColor: "var(--emerald-fresh)",
            }}
          >
            <div
              className="force-white w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--emerald-fresh)",
                color: "#FFFFFF",
              }}
            >
              <ArrowDownLeft className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p
                className="text-sm font-semibold leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                Catat Pemasukan
              </p>
              <p
                className="mt-0.5 text-xs font-normal leading-snug"
                style={{ color: "var(--text-muted)" }}
              >
                Dana suami/istri, modal proyek, refund
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
