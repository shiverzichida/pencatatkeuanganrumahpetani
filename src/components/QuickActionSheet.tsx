"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ScanText,
  X,
  ArrowLeft,
  Check,
} from "lucide-react";
import { ExpenseItem } from "@/types/expense";
import { formatDateDMonthY, formatRupiah } from "@/lib/utils";

interface QuickActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  unpaidItems: ExpenseItem[];
  nextContractorWeek: number;
  onAddExpense: () => void;
  onAddIncome: () => void;
  onUploadReceipt: () => void;
  onMarkPaid: (item: ExpenseItem) => void;
  onRecordContractorPayment: (nextWeekNo: number) => void;
  onRecordDirectPayment: () => void;
}

export const QuickActionSheet: React.FC<QuickActionSheetProps> = ({
  isOpen,
  onClose,
  unpaidItems,
  nextContractorWeek,
  onAddExpense,
  onAddIncome,
  onUploadReceipt,
  onMarkPaid,
  onRecordContractorPayment,
  onRecordDirectPayment,
}) => {
  const [mode, setMode] = useState<"menu" | "payment">("menu");

  useEffect(() => {
    if (!isOpen) return;
    const resetTimer = window.setTimeout(() => setMode("menu"), 0);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(resetTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Aksi Cepat"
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
          <div className="flex items-center gap-2">
            {mode === "payment" && (
              <button
                type="button"
                onClick={() => setMode("menu")}
                aria-label="Kembali"
                className="p-1.5 -ml-1.5 rounded-lg cursor-pointer"
                style={{ color: "var(--text-secondary)" }}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h3
              className="text-sm font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              {mode === "menu" ? "Aksi Cepat" : "Catat Pembayaran"}
            </h3>
          </div>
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

        {mode === "menu" ? (
          <div className="p-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddExpense();
              }}
              className="rounded-2xl p-3.5 text-left transition-colors active:opacity-85 cursor-pointer border"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="force-white w-9 h-9 rounded-xl flex items-center justify-center mb-2.5"
                style={{
                  backgroundColor: "var(--emerald-deep)",
                  color: "#FFFFFF",
                }}
              >
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Tambah Pengeluaran
              </p>
              <p
                className="mt-0.5 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Material, operasional, bon
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onAddIncome();
              }}
              className="rounded-2xl p-3.5 text-left transition-colors active:opacity-85 cursor-pointer border"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="force-white w-9 h-9 rounded-xl flex items-center justify-center mb-2.5"
                style={{
                  backgroundColor: "var(--emerald-fresh)",
                  color: "#FFFFFF",
                }}
              >
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Tambah Pemasukan
              </p>
              <p
                className="mt-0.5 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Dana masuk BCA Audi
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("payment")}
              className="rounded-2xl p-3.5 text-left transition-colors active:opacity-85 cursor-pointer border"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center mb-2.5"
                style={{
                  backgroundColor: "var(--amber-soft)",
                  color: "var(--amber-text)",
                  border: "1px solid var(--amber-border)",
                }}
              >
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Catat Pembayaran
              </p>
              <p
                className="mt-0.5 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                {unpaidItems.length > 0
                  ? `${unpaidItems.length} bon aktif & upah`
                  : "Termin tukang / lunas"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onUploadReceipt();
              }}
              className="rounded-2xl p-3.5 text-left transition-colors active:opacity-85 cursor-pointer border"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center mb-2.5"
                style={{
                  backgroundColor: "var(--bg-sage)",
                  color: "var(--emerald-deep)",
                }}
              >
                <ScanText className="w-4 h-4" />
              </div>
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Upload Nota
              </p>
              <p
                className="mt-0.5 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Scan foto nota otomatis
              </p>
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-3 max-h-[65vh] overflow-y-auto">
            {unpaidItems.length > 0 && (
              <div className="space-y-2">
                <p
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Lunasi Tagihan / Bon Aktif ({unpaidItems.length})
                </p>
                <ul className="space-y-2">
                  {unpaidItems.slice(0, 5).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 border"
                      style={{
                        backgroundColor: "var(--bg-subtle)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="min-w-0">
                        <p
                          className="text-xs font-semibold truncate"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {item.itemName}
                        </p>
                        <p
                          className="text-[11px] truncate"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {item.vendor || item.category} • {formatDateDMonthY(item.date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="text-xs font-semibold num-tabular"
                          style={{ color: "var(--orange-text)" }}
                        >
                          {formatRupiah(Number(item.totalPrice) || 0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onMarkPaid(item)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                          style={{
                            backgroundColor: "var(--mint-soft)",
                            color: "var(--mint-text)",
                          }}
                        >
                          <Check className="w-3 h-3" />
                          Lunas
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                Pembayaran Baru
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRecordContractorPayment(nextContractorWeek);
                }}
                className="w-full rounded-xl px-4 py-3 text-left flex items-center justify-between border cursor-pointer"
                style={{
                  backgroundColor: "var(--mint-soft)",
                  borderColor: "transparent",
                  color: "var(--mint-text)",
                }}
              >
                <div>
                  <p className="text-xs font-bold">
                    Bayar Termin Tukang (Pekan ke-{nextContractorWeek})
                  </p>
                  <p className="text-[11px] opacity-85">
                    Otomatis masuk ke Jasa Tukang Borongan
                  </p>
                </div>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRecordDirectPayment();
                }}
                className="w-full rounded-xl px-4 py-3 text-left flex items-center justify-between border cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <div>
                  <p className="text-xs font-bold">Catat Pembayaran Lunas Lainnya</p>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Buka form pengeluaran dengan status Lunas
                  </p>
                </div>
                <ArrowUpRight
                  className="w-4 h-4 shrink-0"
                  style={{ color: "var(--text-muted)" }}
                />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
