"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Landmark,
  PlusCircle,
  Edit3,
  Trash2,
  X,
  Calendar,
  FileText,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import {
  INCOME_CATEGORIES,
  IncomeItem,
  PAYMENT_ACCOUNTS,
  TRANSACTION_CREATORS,
} from "@/types/expense";
import {
  DEFAULT_ACCOUNT,
  DEFAULT_CREATOR,
  DEFAULT_INCOME_CATEGORY,
  isInternalTransferIncome,
} from "@/lib/transactionMeta";
import {
  formatDateForInput,
  formatDateIndo,
  formatRupiah,
  getTodayDateInput,
} from "@/lib/utils";

interface IncomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  incomes: IncomeItem[];
  totalExpenses: number;
  initialEditingIncome?: IncomeItem | null;
  onAddIncome: (income: Omit<IncomeItem, "id" | "createdAt">) => Promise<void>;
  onUpdateIncome: (income: IncomeItem) => Promise<void>;
  onDeleteIncome: (id: string) => Promise<void>;
  isLoading: boolean;
}

const QUICK_AMOUNTS = [1000000, 5000000, 10000000, 25000000, 50000000];

export const IncomeModal: React.FC<IncomeModalProps> = ({
  isOpen,
  onClose,
  incomes,
  totalExpenses,
  initialEditingIncome = null,
  onAddIncome,
  onUpdateIncome,
  onDeleteIncome,
  isLoading,
}) => {
  const [date, setDate] = useState<string>("");
  const [account, setAccount] = useState<string>(DEFAULT_ACCOUNT);
  const [category, setCategory] = useState<string>(INCOME_CATEGORIES[0]);
  const [description, setDescription] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const [paymentStatus, setPaymentStatus] = useState<"Diterima" | "Tertunda">("Diterima");
  const [createdBy, setCreatedBy] = useState<string>(DEFAULT_CREATOR);
  const [notes, setNotes] = useState<string>("");
  const [editingIncome, setEditingIncome] = useState<IncomeItem | null>(null);
  const [error, setError] = useState<string>("");
  const descInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setDate(getTodayDateInput());
    setAccount(DEFAULT_ACCOUNT);
    setCategory(INCOME_CATEGORIES[0]);
    setDescription("");
    setAmount(0);
    setPaymentStatus("Diterima");
    setCreatedBy(DEFAULT_CREATOR);
    setNotes("");
    setEditingIncome(null);
    setError("");
  };

  useEffect(() => {
    if (!isOpen) return;
    const initTimer = window.setTimeout(() => {
      if (initialEditingIncome) {
        setEditingIncome(initialEditingIncome);
        setDate(
          formatDateForInput(initialEditingIncome.date) || getTodayDateInput()
        );
        setAccount(initialEditingIncome.account || DEFAULT_ACCOUNT);
        setCategory(initialEditingIncome.category || DEFAULT_INCOME_CATEGORY);
        setDescription(initialEditingIncome.description || "");
        setAmount(Number(initialEditingIncome.amount) || 0);
        setPaymentStatus(initialEditingIncome.paymentStatus || "Diterima");
        setCreatedBy(initialEditingIncome.createdBy || DEFAULT_CREATOR);
        setNotes(initialEditingIncome.notes || "");
        setError("");
      } else {
        setDate(getTodayDateInput());
        setAccount(DEFAULT_ACCOUNT);
        setCategory(INCOME_CATEGORIES[0]);
        setDescription("");
        setAmount(0);
        setPaymentStatus("Diterima");
        setCreatedBy(DEFAULT_CREATOR);
        setNotes("");
        setEditingIncome(null);
        setError("");
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, initialEditingIncome, onClose]);

  if (!isOpen) return null;

  const recognizedIncomes = incomes.filter((item) => !isInternalTransferIncome(item));
  const totalIncome = recognizedIncomes.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );
  const balance = totalIncome - totalExpenses;

  const sortedIncomes = [...incomes].sort((a, b) => {
    const timeA = new Date(a.date).getTime() || 0;
    const timeB = new Date(b.date).getTime() || 0;
    if (timeA !== timeB) return timeB - timeA;
    return (b.id || "").localeCompare(a.id || "");
  });

  const handleStartEdit = (item: IncomeItem) => {
    setEditingIncome(item);
    setDate(formatDateForInput(item.date) || getTodayDateInput());
    setAccount(item.account || DEFAULT_ACCOUNT);
    setCategory(item.category || DEFAULT_INCOME_CATEGORY);
    setDescription(item.description || "");
    setAmount(Number(item.amount) || 0);
    setPaymentStatus(item.paymentStatus || "Diterima");
    setCreatedBy(item.createdBy || DEFAULT_CREATOR);
    setNotes(item.notes || "");
    setError("");
    descInputRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      setError("Sumber / keterangan pemasukan wajib diisi.");
      return;
    }
    if (!amount || amount <= 0) {
      setError("Nominal pemasukan harus lebih dari Rp 0.");
      return;
    }

    const payload = {
      date: date || getTodayDateInput(),
      account: account || DEFAULT_ACCOUNT,
      category: category || DEFAULT_INCOME_CATEGORY,
      description: trimmedDesc,
      amount: Number(amount),
      paymentStatus,
      createdBy: createdBy.trim() || DEFAULT_CREATOR,
      notes: notes.trim(),
    };

    if (editingIncome) {
      await onUpdateIncome({
        ...editingIncome,
        ...payload,
      });
    } else {
      await onAddIncome(payload);
    }
    resetForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="income-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-2xl border border-white/10 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div
              className="force-white w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--emerald-deep)",
                color: "#FFFFFF",
              }}
            >
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="income-modal-title"
                className="text-base font-bold text-white"
              >
                {editingIncome ? "Edit Pemasukan Proyek" : "Catat Pemasukan Proyek"}
              </h2>
              <p className="text-xs font-normal text-slate-400">
                Dana suami/istri, modal proyek, pengembalian dana &amp; lainnya
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pemasukan"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {/* Saldo & Ringkasan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="glass-panel-subtle rounded-xl p-3 border border-emerald-500/25">
              <p className="text-xs font-medium text-slate-400 flex items-center gap-1">
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400" />
                Total Pemasukan
              </p>
              <p className="text-base font-bold num-tabular text-emerald-400 mt-1">
                {formatRupiah(totalIncome)}
              </p>
            </div>

            <div className="glass-panel-subtle rounded-xl p-3 border border-white/10">
              <p className="text-xs font-medium text-slate-400 flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-amber-400" />
                Total Pengeluaran
              </p>
              <p className="text-base font-bold num-tabular text-white mt-1">
                {formatRupiah(totalExpenses)}
              </p>
            </div>

            <div
              className={`glass-panel-subtle rounded-xl p-3 border ${
                balance >= 0 ? "border-emerald-500/40" : "border-rose-500/40"
              }`}
            >
              <p className="text-xs font-medium text-slate-400 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-indigo-400" />
                Saldo Kas Proyek
              </p>
              <p
                className={`text-base font-bold num-tabular mt-1 ${
                  balance >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {formatRupiah(balance)}
              </p>
            </div>
          </div>

          {/* Form Tambah / Edit Pemasukan */}
          <form
            onSubmit={handleSubmit}
            className="glass-panel-subtle rounded-2xl p-4 space-y-3 border border-white/10"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                {editingIncome ? (
                  <>
                    <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                    Edit Pemasukan
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
                    Tambah Pemasukan Baru
                  </>
                )}
              </h3>
              {editingIncome && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300 mb-1 block">
                  Tanggal Masuk
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full text-sm px-3 py-2 glass-input rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 mb-1 block">
                  Kategori Pemasukan
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-sm px-3 py-2 glass-input rounded-xl focus:outline-none"
                >
                  {INCOME_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 mb-1 block">
                Keterangan / Sumber Pemasukan
              </label>
              <input
                ref={descInputRef}
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setError("");
                }}
                placeholder="Contoh: Dana tahap 2 dari suami, Refund kelebihan keramik..."
                className="w-full text-sm px-3 py-2 glass-input rounded-xl focus:outline-none placeholder:text-slate-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-300">
                  Nominal Pemasukan (Rp)
                </label>
                <span className="text-xs font-semibold num-tabular text-emerald-400">
                  {formatRupiah(amount || 0)}
                </span>
              </div>
              <input
                type="number"
                min={0}
                step="any"
                value={amount || ""}
                onChange={(e) => {
                  setAmount(Number(e.target.value) || 0);
                  setError("");
                }}
                placeholder="0"
                className="w-full text-sm px-3 py-2 glass-input rounded-xl focus:outline-none num-tabular"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {QUICK_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmount((prev) => (prev || 0) + preset);
                      setError("");
                    }}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-white/10 transition-colors cursor-pointer num-tabular"
                  >
                    + {preset / 1000000} Jt
                  </button>
                ))}
                {amount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(0)}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 border border-white/10 transition-colors cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300 mb-1 block">
                  Akun / Rekening
                </label>
                <select
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  className="w-full text-sm px-3 py-2 glass-input rounded-xl focus:outline-none"
                >
                  {PAYMENT_ACCOUNTS.map((acc) => (
                    <option key={acc} value={acc}>
                      {acc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 mb-1 block">
                  Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) =>
                    setPaymentStatus(e.target.value as "Diterima" | "Tertunda")
                  }
                  className="w-full text-sm px-3 py-2 glass-input rounded-xl focus:outline-none"
                >
                  <option value="Diterima">Diterima</option>
                  <option value="Tertunda">Tertunda</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 mb-1 block">
                  Dicatat Oleh
                </label>
                <select
                  value={createdBy}
                  onChange={(e) => setCreatedBy(e.target.value)}
                  className="w-full text-sm px-3 py-2 glass-input rounded-xl focus:outline-none"
                >
                  {TRANSACTION_CREATORS.map((creator) => (
                    <option key={creator} value={creator}>
                      {creator}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 mb-1 block">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan tambahan bila ada..."
                className="w-full text-sm px-3 py-2 glass-input rounded-xl focus:outline-none placeholder:text-slate-500"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="force-white w-full py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              style={{
                backgroundColor: "var(--emerald-deep)",
                color: "#FFFFFF",
              }}
            >
              {editingIncome ? (
                <>
                  <Edit3 className="w-4 h-4" />
                  Simpan Perubahan Pemasukan
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" />
                  Simpan Pemasukan
                </>
              )}
            </button>
          </form>

          {/* Riwayat Pemasukan */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Riwayat Pemasukan ({sortedIncomes.length})
            </h3>
            {sortedIncomes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-600 p-5 text-center text-sm text-slate-400">
                Belum ada catatan pemasukan proyek.
              </p>
            ) : (
              <div className="rounded-xl border border-white/10 overflow-hidden">
                {sortedIncomes.map((inc) => (
                  <div
                    key={inc.id}
                    className="p-3.5 border-b border-white/10 last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          {inc.category || DEFAULT_INCOME_CATEGORY}
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1 num-tabular">
                          <Calendar className="w-3 h-3" />
                          {formatDateIndo(inc.date)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-white break-words">
                        {inc.description}
                      </p>
                      <p className="text-xs font-normal text-slate-400">
                        {inc.account || DEFAULT_ACCOUNT} • Pencatat:{" "}
                        {inc.createdBy || DEFAULT_CREATOR}
                      </p>
                      {inc.notes && (
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                          <FileText className="w-3 h-3 shrink-0" />
                          <span className="break-words">{inc.notes}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="text-sm font-semibold num-tabular text-emerald-400">
                        + {formatRupiah(Number(inc.amount) || 0)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(inc)}
                          disabled={isLoading}
                          title="Edit Pemasukan"
                          aria-label={`Edit pemasukan ${inc.description}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-amber-500/15 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              confirm(
                                `Hapus catatan pemasukan "${inc.description}" (${formatRupiah(
                                  Number(inc.amount) || 0
                                )})?`
                              )
                            ) {
                              onDeleteIncome(inc.id);
                            }
                          }}
                          disabled={isLoading}
                          title="Hapus Pemasukan"
                          aria-label={`Hapus pemasukan ${inc.description}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
