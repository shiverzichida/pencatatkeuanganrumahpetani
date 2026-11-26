"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ClipboardPaste,
  CornerUpRight,
  Eraser,
  FileUp,
  MessageSquareText,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { CATEGORIES, ExpenseItem } from "@/types/expense";
import { formatRupiah, getTodayDateInput } from "@/lib/utils";
import {
  SAMPLE_WHATSAPP_CHAT,
  WhatsAppDraftTransaction,
  parseWhatsAppConversation,
} from "@/lib/whatsappParser";

interface WhatsAppImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  onImportExpenses: (
    items: Omit<ExpenseItem, "id" | "createdAt">[]
  ) => Promise<void>;
  onSendToForm: (draft: WhatsAppDraftTransaction) => void;
  isLoading: boolean;
}

export const WhatsAppImportModal: React.FC<WhatsAppImportModalProps> = ({
  isOpen,
  onClose,
  categories,
  onImportExpenses,
  onSendToForm,
  isLoading,
}) => {
  const [rawText, setRawText] = useState("");
  const [fallbackDate, setFallbackDate] = useState("");
  const [drafts, setDrafts] = useState<WhatsAppDraftTransaction[]>([]);
  const [hasParsed, setHasParsed] = useState(false);
  const [ignoredLines, setIgnoredLines] = useState(0);
  const [clipboardNotice, setClipboardNotice] = useState("");
  const [validationError, setValidationError] = useState("");
  const [validationTriggered, setValidationTriggered] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      setFallbackDate(getTodayDateInput());
      setClipboardNotice("");
      setValidationError("");
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const availableCategories = (
    categories && categories.length > 0 ? categories : [...CATEGORIES]
  )
    .slice()
    .sort((a, b) => a.localeCompare(b, "id-ID"));

  const handlePasteClipboard = async () => {
    setClipboardNotice("");
    if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
      setClipboardNotice(
        "Browser membatasi baca clipboard otomatis. Tempel manual (Ctrl+V / Tekan Lama) ke kotak teks di bawah."
      );
      textareaRef.current?.focus();
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardNotice("Clipboard kosong atau tidak berisi teks.");
        return;
      }
      setRawText(text);
    } catch {
      setClipboardNotice(
        "Izin clipboard ditolak. Silakan tempel manual (Ctrl+V / Tekan Lama) di kotak teks."
      );
      textareaRef.current?.focus();
    }
  };

  const handleUploadTxt = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setRawText(content);
      setClipboardNotice(`File "${file.name}" dimuat. Klik "Ubah ke Transaksi".`);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleParse = () => {
    setValidationError("");
    setValidationTriggered(false);
    setClipboardNotice("");
    const result = parseWhatsAppConversation(rawText, {
      fallbackDate: fallbackDate || getTodayDateInput(),
      categories: availableCategories,
    });
    setDrafts(result.items);
    setIgnoredLines(result.ignoredLines);
    setHasParsed(true);
  };

  const handleClear = () => {
    setRawText("");
    setDrafts([]);
    setHasParsed(false);
    setIgnoredLines(0);
    setClipboardNotice("");
    setValidationError("");
    setValidationTriggered(false);
  };

  const updateDraft = (
    tempId: string,
    patch: Partial<WhatsAppDraftTransaction>
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d))
    );
    if (validationError) setValidationError("");
  };

  const handleTogglePriceMode = (draft: WhatsAppDraftTransaction) => {
    const baseAmount =
      draft.parsedAmount && draft.parsedAmount > 0
        ? draft.parsedAmount
        : draft.priceMode === "unit"
        ? draft.unitPrice
        : draft.totalPrice;

    if (draft.priceMode === "total") {
      const nextUnitPrice = baseAmount;
      const nextTotal = Math.round(draft.qty * nextUnitPrice);
      updateDraft(draft.tempId, {
        priceMode: "unit",
        unitPrice: nextUnitPrice,
        totalPrice: nextTotal,
        parsedAmount: baseAmount,
      });
    } else {
      const nextTotal = baseAmount;
      const nextUnitPrice =
        draft.qty > 0 ? Math.round(nextTotal / draft.qty) : nextTotal;
      updateDraft(draft.tempId, {
        priceMode: "total",
        unitPrice: nextUnitPrice,
        totalPrice: nextTotal,
        parsedAmount: baseAmount,
      });
    }
  };

  const handleApplyAllSuggestions = () => {
    setDrafts((prev) =>
      prev.map((d) =>
        d.selected && !d.category && d.suggestedCategory
          ? { ...d, category: d.suggestedCategory }
          : d
      )
    );
    setValidationError("");
  };

  const selectedDrafts = drafts.filter((d) => d.selected);
  const selectedTotal = selectedDrafts.reduce(
    (sum, d) => sum + (Number(d.totalPrice) || 0),
    0
  );
  const emptySuggestedCount = selectedDrafts.filter(
    (d) => !d.category && Boolean(d.suggestedCategory)
  ).length;

  const handleSaveBatch = async () => {
    if (selectedDrafts.length === 0) {
      setValidationError("Pilih minimal 1 transaksi untuk disimpan.");
      return;
    }
    const invalidCat = selectedDrafts.find((d) => !d.category.trim());
    if (invalidCat) {
      setValidationTriggered(true);
      setValidationError(
        `Kategori untuk "${invalidCat.itemName || "item"}" masih kosong. Pilih kategori terlebih dahulu.`
      );
      return;
    }
    const invalidItem = selectedDrafts.find(
      (d) => !d.itemName.trim() || d.totalPrice <= 0
    );
    if (invalidItem) {
      setValidationTriggered(true);
      setValidationError(
        "Pastikan setiap transaksi terpilih memiliki nama barang dan nominal lebih dari Rp 0."
      );
      return;
    }

    setValidationError("");
    const payload: Omit<ExpenseItem, "id" | "createdAt">[] = selectedDrafts.map(
      (d) => ({
        date: d.date || fallbackDate || getTodayDateInput(),
        category: d.category,
        itemName: d.itemName.trim(),
        qty: Number(d.qty) || 1,
        unit: d.unit.trim() || "ls",
        unitPrice: Number(d.unitPrice) || 0,
        totalPrice: Number(d.totalPrice) || 0,
        vendor: d.vendor.trim(),
        paymentStatus: d.paymentStatus,
        notes: d.notes.trim(),
      })
    );

    await onImportExpenses(payload);
    handleClear();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-import-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-4xl max-h-[92vh] rounded-2xl border border-white/10 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
              <MessageSquareText className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="wa-import-modal-title"
                className="text-base sm:text-lg font-bold text-white"
              >
                Impor Transaksi dari Chat WhatsApp
              </h2>
              <p className="text-xs text-slate-400">
                Tempel percakapan atau nota WA, lalu ubah otomatis menjadi daftar transaksi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal impor WhatsApp"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* Input Panel */}
          <div className="glass-panel-subtle rounded-2xl p-4 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePasteClipboard}
                  className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-emerald-400" />
                  Tempel Clipboard
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,text/plain"
                  onChange={handleUploadTxt}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileUp className="w-3.5 h-3.5 text-emerald-400" />
                  Upload .txt WA
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRawText(SAMPLE_WHATSAPP_CHAT);
                    setClipboardNotice("Contoh percakapan dimuat. Klik \"Ubah ke Transaksi\".");
                  }}
                  className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Isi Contoh
                </button>

                {rawText && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5 text-rose-400" />
                    Bersihkan
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="wa-fallback-date"
                  className="text-[11px] font-semibold text-slate-300 whitespace-nowrap"
                >
                  Tanggal Default:
                </label>
                <input
                  id="wa-fallback-date"
                  type="date"
                  value={fallbackDate}
                  onChange={(e) => setFallbackDate(e.target.value)}
                  className="glass-input rounded-xl px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <textarea
              ref={textareaRef}
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Tempel chat WhatsApp di sini, misalnya:\n[26/11/2026, 09.15] Mandor Budi: Beli semen 10 sak @82rb sama pasir 2 pickup @230rb di TB Mitra\nOngkir truk 150rb`}
              className="w-full glass-input rounded-xl p-3 text-xs sm:text-sm font-mono leading-relaxed placeholder:text-slate-500"
            />

            {clipboardNotice && (
              <p className="text-xs text-slate-300 font-medium">{clipboardNotice}</p>
            )}

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-[11px] text-slate-400">
                Mendukung format export WA (`[DD/MM/YYYY, HH.mm]`, Android `DD/MM/YY -`), chat biasa, multi-item, hingga tag bon/tempo.
              </p>
              <button
                type="button"
                onClick={handleParse}
                disabled={!rawText.trim()}
                className="min-h-11 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 disabled:opacity-50 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Wand2 className="w-4 h-4" />
                Ubah ke Transaksi
              </button>
            </div>
          </div>

          {/* Empty Parse Result */}
          {hasParsed && drafts.length === 0 && (
            <div className="glass-panel-subtle rounded-2xl p-6 border border-amber-500/30 text-center space-y-2">
              <p className="text-sm font-bold text-white">
                Belum ada baris transaksi bernominal yang terdeteksi
              </p>
              <p className="text-xs text-slate-300 max-w-lg mx-auto leading-relaxed">
                Pastikan tiap baris pengeluaran memuat nama barang dan nominal harga, misalnya{" "}
                <code className="text-emerald-300">Semen 10 sak @82rb</code>,{" "}
                <code className="text-emerald-300">Besi 15 btg 1.080.000</code>, atau{" "}
                <code className="text-emerald-300">Ongkir truk 150rb</code>.
              </p>
            </div>
          )}

          {/* Parsed Drafts Review Panel */}
          {drafts.length > 0 && (
            <div className="space-y-3">
              {/* Summary Bar */}
              <div className="glass-panel-subtle rounded-xl px-4 py-3 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="font-bold text-white">
                    {drafts.length} transaksi terdeteksi
                  </span>
                  {ignoredLines > 0 && (
                    <span className="text-slate-400">
                      ({ignoredLines} baris non-transaksi dilewati)
                    </span>
                  )}
                  {emptySuggestedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyAllSuggestions}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      Pakai Saran Kategori ({emptySuggestedCount})
                    </button>
                  )}
                </div>

                <div className="text-xs sm:text-sm font-bold text-slate-300">
                  Total Terpilih ({selectedDrafts.length}):{" "}
                  <span className="font-mono font-black text-emerald-400">
                    {formatRupiah(selectedTotal)}
                  </span>
                </div>
              </div>

              {/* Editable Draft Cards */}
              <div className="space-y-2.5">
                {drafts.map((draft, idx) => {
                  const missingCategory =
                    validationTriggered && draft.selected && !draft.category.trim();
                  return (
                    <div
                      key={draft.tempId}
                      className={`glass-panel-subtle rounded-2xl p-3.5 sm:p-4 border space-y-3 transition-opacity ${
                        draft.selected
                          ? missingCategory
                            ? "border-rose-500/60"
                            : "border-white/10"
                          : "border-white/5 opacity-60"
                      }`}
                    >
                      {/* Top Row: Checkbox, Date, Status, Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <label className="inline-flex items-center gap-2 cursor-pointer min-h-10 px-1">
                            <input
                              type="checkbox"
                              checked={draft.selected}
                              onChange={(e) =>
                                updateDraft(draft.tempId, {
                                  selected: e.target.checked,
                                })
                              }
                              className="h-4 w-4 accent-emerald-500"
                            />
                            <span className="text-xs font-bold text-slate-300">
                              #{idx + 1}
                            </span>
                          </label>

                          <input
                            type="date"
                            value={draft.date}
                            onChange={(e) =>
                              updateDraft(draft.tempId, { date: e.target.value })
                            }
                            aria-label={`Tanggal item ${idx + 1}`}
                            className="glass-input rounded-lg px-2.5 py-1.5 text-xs"
                          />

                          <select
                            value={draft.paymentStatus}
                            onChange={(e) =>
                              updateDraft(draft.tempId, {
                                paymentStatus: e.target.value as
                                  | "Lunas"
                                  | "Bon / Tempo",
                              })
                            }
                            aria-label={`Status pembayaran item ${idx + 1}`}
                            className="glass-input rounded-lg px-2.5 py-1.5 text-xs bg-slate-900 text-white"
                          >
                            <option value="Lunas" className="bg-slate-900">
                              Lunas
                            </option>
                            <option value="Bon / Tempo" className="bg-slate-900">
                              Bon / Tempo
                            </option>
                          </select>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onSendToForm(draft);
                              onClose();
                            }}
                            className="min-h-10 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            title="Buka item ini di formulir utama"
                          >
                            <CornerUpRight className="w-3.5 h-3.5" />
                            Isi ke Form
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDrafts((prev) =>
                                prev.filter((d) => d.tempId !== draft.tempId)
                              )
                            }
                            aria-label={`Hapus draft ${draft.itemName}`}
                            className="min-h-10 min-w-10 p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 inline-flex items-center justify-center cursor-pointer"
                            title="Hapus baris ini"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Item Name & Category */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Uraian Barang / Pekerjaan
                          </label>
                          <input
                            type="text"
                            value={draft.itemName}
                            onChange={(e) =>
                              updateDraft(draft.tempId, {
                                itemName: e.target.value,
                              })
                            }
                            className="w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Kategori Pos Biaya <span className="text-rose-400">*</span>
                          </label>
                          <select
                            value={draft.category}
                            onChange={(e) =>
                              updateDraft(draft.tempId, {
                                category: e.target.value,
                              })
                            }
                            className={`w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm bg-slate-900 ${
                              missingCategory
                                ? "border-rose-500 text-rose-300"
                                : draft.category
                                ? "text-white"
                                : "text-slate-400"
                            }`}
                          >
                            <option value="" className="bg-slate-900 text-slate-400">
                              -- Pilih Kategori --
                            </option>
                            {availableCategories.map((cat) => (
                              <option
                                key={cat}
                                value={cat}
                                className="bg-slate-900 text-white"
                              >
                                {cat}
                              </option>
                            ))}
                          </select>

                          {!draft.category && draft.suggestedCategory && (
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft(draft.tempId, {
                                  category: draft.suggestedCategory!,
                                })
                              }
                              className="mt-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              Saran: {draft.suggestedCategory}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Qty, Satuan, Harga Satuan, Total */}
                      <div className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-4 sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Qty
                          </label>
                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            value={draft.qty}
                            onChange={(e) => {
                              const nextQty = parseFloat(e.target.value) || 0;
                              updateDraft(draft.tempId, {
                                qty: nextQty,
                                totalPrice: Math.round(nextQty * draft.unitPrice),
                              });
                            }}
                            className="w-full glass-input rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-center"
                          />
                        </div>

                        <div className="col-span-4 sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Satuan
                          </label>
                          <input
                            type="text"
                            value={draft.unit}
                            onChange={(e) =>
                              updateDraft(draft.tempId, { unit: e.target.value })
                            }
                            className="w-full glass-input rounded-xl px-2.5 py-2 text-xs font-semibold text-center"
                          />
                        </div>

                        <div className="col-span-4 sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Harga Satuan (Rp)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="100"
                            value={draft.unitPrice}
                            onChange={(e) => {
                              const nextPrice = parseInt(e.target.value, 10) || 0;
                              updateDraft(draft.tempId, {
                                unitPrice: nextPrice,
                                priceMode: "unit",
                                totalPrice: Math.round(draft.qty * nextPrice),
                              });
                            }}
                            className="w-full glass-input rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-right text-emerald-400"
                          />
                        </div>

                        <div className="col-span-12 sm:col-span-4 flex flex-col items-end justify-center">
                          <span className="text-[10px] text-slate-400">
                            Subtotal
                          </span>
                          <span className="text-sm font-black font-mono tabular-nums text-emerald-400">
                            {formatRupiah(draft.totalPrice)}
                          </span>
                          {draft.qty > 1 && (
                            <button
                              type="button"
                              onClick={() => handleTogglePriceMode(draft)}
                              className="text-[10px] text-amber-300 hover:underline cursor-pointer mt-0.5"
                            >
                              {draft.priceMode === "total"
                                ? "Mode: Total dibagi qty (Ubah)"
                                : "Mode: Harga satuan (Ubah)"}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Vendor & Notes */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Toko / Penerima
                          </label>
                          <input
                            type="text"
                            value={draft.vendor}
                            onChange={(e) =>
                              updateDraft(draft.tempId, { vendor: e.target.value })
                            }
                            placeholder="Nama toko / tukang..."
                            className="w-full glass-input rounded-xl px-3 py-1.5 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Catatan
                          </label>
                          <input
                            type="text"
                            value={draft.notes}
                            onChange={(e) =>
                              updateDraft(draft.tempId, { notes: e.target.value })
                            }
                            className="w-full glass-input rounded-xl px-3 py-1.5 text-xs"
                          />
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-400 truncate">
                        Sumber baris: {draft.sourceLine}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/10 space-y-2.5 shrink-0">
          {validationError && (
            <div
              role="alert"
              className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleSaveBatch}
              disabled={selectedDrafts.length === 0 || isLoading}
              className="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-bold bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 disabled:opacity-50 text-slate-950 rounded-xl shadow-lg transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {isLoading
                ? "Menyimpan..."
                : `Simpan ${selectedDrafts.length} Transaksi`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
