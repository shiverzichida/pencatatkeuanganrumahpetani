"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  CornerUpRight,
  Image as ImageIcon,
  KeyRound,
  Plus,
  RotateCw,
  ScanText,
  Sparkles,
  Trash2,
  UploadCloud,
  Wand2,
  X,
} from "lucide-react";
import { CATEGORIES, ExpenseItem } from "@/types/expense";
import { formatRupiah, getTodayDateInput } from "@/lib/utils";
import {
  compressReceiptImage,
  readFileAsDataUrl,
  rotateReceiptImage,
} from "@/lib/imageUtils";
import { suggestCategoryForItem } from "@/lib/quickParser";
import { parseReceiptText, runReceiptOcr } from "@/lib/receiptParser";
import { WhatsAppDraftTransaction } from "@/lib/whatsappParser";

const GEMINI_KEY_STORAGE = "gemini_receipt_api_key";

interface ReceiptImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  initialImageDataUrl?: string | null;
  onImportExpenses: (
    items: Omit<ExpenseItem, "id" | "createdAt">[]
  ) => Promise<void>;
  onSendToForm: (draft: WhatsAppDraftTransaction, receiptUrl?: string) => void;
  isLoading: boolean;
}

export const ReceiptImportModal: React.FC<ReceiptImportModalProps> = ({
  isOpen,
  onClose,
  categories,
  initialImageDataUrl,
  onImportExpenses,
  onSendToForm,
  isLoading,
}) => {
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [compressedReceiptUrl, setCompressedReceiptUrl] = useState("");
  const [attachReceiptPhoto, setAttachReceiptPhoto] = useState(true);
  const [scanMode, setScanMode] = useState<"ocr" | "ai">("ocr");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState("");
  const [scanError, setScanError] = useState("");

  const [rawOcrText, setRawOcrText] = useState("");
  const [fallbackDate, setFallbackDate] = useState("");
  const [drafts, setDrafts] = useState<WhatsAppDraftTransaction[]>([]);
  const [hasScanned, setHasScanned] = useState(false);
  const [ignoredLines, setIgnoredLines] = useState(0);
  const [validationError, setValidationError] = useState("");
  const [validationTriggered, setValidationTriggered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const lastAutoScannedRef = useRef<string | null>(null);

  const availableCategories = (
    categories && categories.length > 0 ? categories : [...CATEGORIES]
  )
    .slice()
    .sort((a, b) => a.localeCompare(b, "id-ID"));

  const runScanOnImage = useCallback(
    async (
      targetImageUrl: string,
      mode: "ocr" | "ai",
      currentFallbackDate: string,
      apiKeyValue: string
    ) => {
      if (!targetImageUrl) return;
      setIsScanning(true);
      setScanProgress(5);
      setScanError("");
      setValidationError("");
      setValidationTriggered(false);

      try {
        if (mode === "ai") {
          setScanStatus("Mengirim foto nota ke Gemini Vision AI...");
          setScanProgress(35);
          const compactForAi = await compressReceiptImage(targetImageUrl, {
            maxDimension: 1400,
            maxChars: 800000,
          });
          const res = await fetch("/api/scan-receipt", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              imageDataUrl: compactForAi,
              apiKey: apiKeyValue.trim(),
              fallbackDate: currentFallbackDate || getTodayDateInput(),
            }),
          });
          const json = (await res.json()) as {
            status?: string;
            message?: string;
            data?: {
              vendor?: string;
              date?: string;
              paymentStatus?: "Lunas" | "Bon / Tempo";
              rawText?: string;
              items?: {
                itemName?: string;
                qty?: number;
                unit?: string;
                unitPrice?: number;
                totalPrice?: number;
              }[];
            };
          };

          if (!res.ok || json.status !== "success" || !json.data) {
            throw new Error(
              json.message || "Gagal membaca nota dengan Gemini AI."
            );
          }

          const aiVendor = (json.data.vendor || "").trim();
          const aiDate =
            json.data.date && /^\d{4}-\d{2}-\d{2}$/.test(json.data.date)
              ? json.data.date
              : currentFallbackDate || getTodayDateInput();
          const aiStatus: "Lunas" | "Bon / Tempo" =
            json.data.paymentStatus === "Bon / Tempo" ? "Bon / Tempo" : "Lunas";

          setRawOcrText(json.data.rawText || "");
          const aiDrafts: WhatsAppDraftTransaction[] = (json.data.items || [])
            .filter((it) => (it.itemName || "").trim() && (Number(it.totalPrice) || 0) > 0)
            .map((it, idx) => {
              const itemName = (it.itemName || "").trim();
              const qty = Number(it.qty) > 0 ? Number(it.qty) : 1;
              const totalPrice = Math.round(Number(it.totalPrice) || 0);
              const unitPrice =
                Number(it.unitPrice) > 0
                  ? Math.round(Number(it.unitPrice))
                  : Math.round(totalPrice / qty);
              return {
                tempId: `ai-${Date.now()}-${idx + 1}`,
                selected: true,
                date: aiDate,
                category: "",
                suggestedCategory: suggestCategoryForItem(
                  itemName,
                  availableCategories
                ),
                itemName,
                qty,
                unit: (it.unit || "pcs").trim() || "pcs",
                unitPrice,
                totalPrice,
                priceMode: qty === 1 ? "total" : "unit",
                parsedAmount: qty === 1 ? totalPrice : unitPrice,
                vendor: aiVendor,
                paymentStatus: aiStatus,
                notes: aiVendor
                  ? `Dari foto nota • ${aiVendor}`
                  : "Dari foto nota",
                sourceLine: itemName,
              };
            });

          setDrafts(aiDrafts);
          setIgnoredLines(0);
          setHasScanned(true);
          setScanProgress(100);
          setScanStatus("Selesai membaca nota dengan AI.");
          return;
        }

        // Mode OCR Browser (Gratis, tanpa API Key)
        const text = await runReceiptOcr(targetImageUrl, (pct, label) => {
          setScanProgress(pct);
          setScanStatus(label);
        });
        setRawOcrText(text);
        const parsed = parseReceiptText(text, {
          fallbackDate: currentFallbackDate || getTodayDateInput(),
          categories: availableCategories,
        });
        setDrafts(parsed.items);
        setIgnoredLines(parsed.ignoredLines);
        setHasScanned(true);
      } catch (err) {
        setScanError(
          err instanceof Error
            ? err.message
            : "Gagal memindai teks nota. Anda tetap bisa mengisi item secara manual di bawah."
        );
        setHasScanned(true);
      } finally {
        setIsScanning(false);
      }
    },
    [availableCategories]
  );

  useEffect(() => {
    if (!isOpen) {
      lastAutoScannedRef.current = null;
      return;
    }

    const savedKey =
      typeof window !== "undefined"
        ? localStorage.getItem(GEMINI_KEY_STORAGE) || ""
        : "";
    const today = getTodayDateInput();

    const timer = window.setTimeout(() => {
      setFallbackDate(today);
      setGeminiApiKey(savedKey);
      setScanError("");
      setValidationError("");
      setValidationTriggered(false);

      if (
        initialImageDataUrl &&
        initialImageDataUrl !== lastAutoScannedRef.current
      ) {
        lastAutoScannedRef.current = initialImageDataUrl;
        setImageDataUrl(initialImageDataUrl);
        setCompressedReceiptUrl(initialImageDataUrl);
        runScanOnImage(initialImageDataUrl, scanMode, today, savedKey);
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, initialImageDataUrl, onClose, runScanOnImage, scanMode]);

  if (!isOpen) return null;

  const handleLoadImageFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setScanError("Pilih file gambar (JPG, PNG, atau WEBP) dari galeri atau kamera.");
      return;
    }
    setScanError("");
    try {
      const fullDataUrl = await readFileAsDataUrl(file);
      const compactUrl = await compressReceiptImage(file);
      setImageDataUrl(fullDataUrl);
      setCompressedReceiptUrl(compactUrl);
      await runScanOnImage(
        fullDataUrl,
        scanMode,
        fallbackDate || getTodayDateInput(),
        geminiApiKey
      );
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : "Gagal memuat file foto nota."
      );
    }
  };

  const handleFileInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await handleLoadImageFile(file);
  };

  const handleRotatePhoto = async () => {
    if (!imageDataUrl || isScanning) return;
    try {
      const rotated = await rotateReceiptImage(imageDataUrl, 90);
      const compact = await compressReceiptImage(rotated);
      setImageDataUrl(rotated);
      setCompressedReceiptUrl(compact);
      await runScanOnImage(
        rotated,
        scanMode,
        fallbackDate || getTodayDateInput(),
        geminiApiKey
      );
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : "Gagal memutar gambar."
      );
    }
  };

  const handleParseEditedText = () => {
    setValidationError("");
    setValidationTriggered(false);
    const parsed = parseReceiptText(rawOcrText, {
      fallbackDate: fallbackDate || getTodayDateInput(),
      categories: availableCategories,
    });
    setDrafts(parsed.items);
    setIgnoredLines(parsed.ignoredLines);
    setHasScanned(true);
  };

  const handleAddManualRow = () => {
    const firstVendor = drafts[0]?.vendor || "";
    const firstDate = drafts[0]?.date || fallbackDate || getTodayDateInput();
    setDrafts((prev) => [
      ...prev,
      {
        tempId: `rcpt-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        selected: true,
        date: firstDate,
        category: "",
        itemName: "",
        qty: 1,
        unit: "pcs",
        unitPrice: 0,
        totalPrice: 0,
        priceMode: "unit",
        vendor: firstVendor,
        paymentStatus: "Lunas",
        notes: firstVendor ? `Dari foto nota • ${firstVendor}` : "Dari foto nota",
        sourceLine: "Input manual dari foto nota",
      },
    ]);
    setHasScanned(true);
  };

  const handleClearAll = () => {
    setImageDataUrl("");
    setCompressedReceiptUrl("");
    setRawOcrText("");
    setDrafts([]);
    setHasScanned(false);
    setIgnoredLines(0);
    setScanProgress(0);
    setScanStatus("");
    setScanError("");
    setValidationError("");
    setValidationTriggered(false);
    lastAutoScannedRef.current = null;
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
    const receiptToAttach =
      attachReceiptPhoto && compressedReceiptUrl ? compressedReceiptUrl : "";

    const payload: Omit<ExpenseItem, "id" | "createdAt">[] = selectedDrafts.map(
      (d) => ({
        date: d.date || fallbackDate || getTodayDateInput(),
        category: d.category,
        itemName: d.itemName.trim(),
        qty: Number(d.qty) || 1,
        unit: d.unit.trim() || "pcs",
        unitPrice: Number(d.unitPrice) || 0,
        totalPrice: Number(d.totalPrice) || 0,
        vendor: d.vendor.trim(),
        paymentStatus: d.paymentStatus,
        notes: d.notes.trim(),
        receiptUrl: receiptToAttach,
      })
    );

    await onImportExpenses(payload);
    handleClearAll();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-import-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-4xl max-h-[92vh] rounded-2xl border border-white/10 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
              <ScanText className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="receipt-import-modal-title"
                className="text-base sm:text-lg font-bold text-white"
              >
                Input Transaksi dari Foto Nota
              </h2>
              <p className="text-xs text-slate-400">
                Upload nota dari galeri atau kamera, lalu ubah isinya menjadi daftar transaksi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal upload nota"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* Upload & Scan Controls */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) await handleLoadImageFile(file);
            }}
            className={`glass-panel-subtle rounded-2xl p-4 border space-y-3 transition-colors ${
              isDragging ? "border-emerald-400 bg-emerald-500/10" : "border-white/10"
            }`}
          >
            {/* Hidden Inputs: Galeri (tanpa capture) & Kamera (capture="environment") */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileInputChange}
              className="hidden"
            />

            {/* Top Row: Mode & Tanggal Default */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setScanMode("ocr")}
                  className={`min-h-10 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    scanMode === "ocr"
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                  }`}
                >
                  OCR Browser (Gratis)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScanMode("ai");
                    if (!geminiApiKey) setShowKeyInput(true);
                  }}
                  className={`min-h-10 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                    scanMode === "ai"
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                      : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Vision (Nota Tulisan Tangan)
                </button>
                {scanMode === "ai" && (
                  <button
                    type="button"
                    onClick={() => setShowKeyInput((prev) => !prev)}
                    className="min-h-10 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    API Key
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="receipt-fallback-date"
                  className="text-[11px] font-semibold text-slate-300 whitespace-nowrap"
                >
                  Tanggal Default:
                </label>
                <input
                  id="receipt-fallback-date"
                  type="date"
                  value={fallbackDate}
                  onChange={(e) => setFallbackDate(e.target.value)}
                  className="glass-input rounded-xl px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* Optional Gemini Key Box */}
            {scanMode === "ai" && showKeyInput && (
              <div className="rounded-xl p-3 bg-slate-900/80 border border-white/10 space-y-1.5">
                <label
                  htmlFor="gemini-receipt-key"
                  className="block text-[11px] font-semibold text-slate-300"
                >
                  Gemini API Key Opsional (disimpan lokal di browser Anda, kosongkan jika sudah diatur di Vercel)
                </label>
                <input
                  id="gemini-receipt-key"
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => {
                    const val = e.target.value;
                    setGeminiApiKey(val);
                    if (typeof window !== "undefined") {
                      localStorage.setItem(GEMINI_KEY_STORAGE, val);
                    }
                  }}
                  placeholder="AIza..."
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
            )}

            {/* Dropzone or Side-by-Side Image + OCR Text */}
            {!imageDataUrl ? (
              <div className="rounded-2xl border border-dashed border-slate-600 p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">
                    Upload Foto Nota Belanja atau Struk Toko
                  </p>
                  <p className="text-xs text-slate-400">
                    Pilih dari galeri HP, foto langsung pakai kamera, atau seret file gambar ke sini
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-11 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Pilih Foto / Galeri
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-11 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Ambil Kamera
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
                {/* Preview Foto Nota + Aksi Foto */}
                <div className="md:col-span-5 space-y-2">
                  <div className="rounded-xl border border-white/10 bg-slate-900/80 p-2 flex items-center justify-center overflow-hidden">
                    <img
                      src={imageDataUrl}
                      alt="Foto Nota Diupload"
                      className="max-h-64 w-full object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        runScanOnImage(
                          imageDataUrl,
                          scanMode,
                          fallbackDate || getTodayDateInput(),
                          geminiApiKey
                        )
                      }
                      disabled={isScanning}
                      className="min-h-10 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <ScanText className="w-3.5 h-3.5" />
                      Scan Ulang
                    </button>
                    <button
                      type="button"
                      onClick={handleRotatePhoto}
                      disabled={isScanning}
                      className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Putar foto 90 derajat"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      Putar 90°
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      disabled={isScanning}
                      className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      Ganti
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      disabled={isScanning}
                      className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>

                {/* Teks Hasil Scan (Editable) */}
                <div className="md:col-span-7 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="receipt-ocr-text"
                      className="text-xs font-semibold text-slate-200"
                    >
                      Teks Hasil Scan Nota (bisa diedit bila ada huruf/angka kurang tepat)
                    </label>
                  </div>

                  {isScanning && (
                    <div className="rounded-xl p-3 bg-slate-900/80 border border-emerald-500/30 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-emerald-300 font-semibold">
                        <span>{scanStatus || "Memindai nota..."}</span>
                        <span className="font-mono">{scanProgress}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 transition-all duration-200"
                          style={{ width: `${scanProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {scanError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-medium"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{scanError}</span>
                    </div>
                  )}

                  <textarea
                    id="receipt-ocr-text"
                    rows={6}
                    value={rawOcrText}
                    onChange={(e) => setRawOcrText(e.target.value)}
                    placeholder="Teks hasil pembacaan nota akan muncul di sini. Anda juga bisa mengetik/memperbaiki baris nota lalu klik 'Ubah Teks ke Transaksi'."
                    className="w-full glass-input rounded-xl p-3 text-xs font-mono leading-relaxed placeholder:text-slate-500"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleAddManualRow}
                      className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-emerald-400" />
                      Tambah Baris Manual
                    </button>

                    <button
                      type="button"
                      onClick={handleParseEditedText}
                      disabled={!rawOcrText.trim() || isScanning}
                      className="min-h-10 px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Ubah Teks ke Transaksi
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Empty Result Notice */}
          {hasScanned && !isScanning && drafts.length === 0 && (
            <div className="glass-panel-subtle rounded-2xl p-5 border border-amber-500/30 text-center space-y-2.5">
              <p className="text-sm font-bold text-white">
                Belum ada baris transaksi bernominal yang terdeteksi otomatis dari nota ini
              </p>
              <p className="text-xs text-slate-300 max-w-lg mx-auto leading-relaxed">
                Jika nota berupa tulisan tangan atau foto kurang jelas, Anda bisa memperbaiki teks di kotak atas, mencoba mode <strong>AI Vision</strong>, atau klik <strong>Tambah Baris Manual</strong> sambil melihat foto nota.
              </p>
              <button
                type="button"
                onClick={handleAddManualRow}
                className="min-h-10 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Baris Manual dari Foto Ini
              </button>
            </div>
          )}

          {/* Parsed Drafts */}
          {drafts.length > 0 && (
            <div className="space-y-3">
              {/* Summary Bar */}
              <div className="glass-panel-subtle rounded-xl px-4 py-3 border border-white/10 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="font-bold text-white">
                      {drafts.length} transaksi dari nota
                    </span>
                    {ignoredLines > 0 && (
                      <span className="text-slate-400">
                        ({ignoredLines} baris header/total dilewati)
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

                {compressedReceiptUrl && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={attachReceiptPhoto}
                      onChange={(e) => setAttachReceiptPhoto(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    <span>
                      Lampirkan foto nota ini sebagai bukti pada transaksi yang disimpan
                    </span>
                  </label>
                )}
              </div>

              {/* Draft Cards */}
              <div className="space-y-2.5">
                {drafts.map((draft, idx) => {
                  const missingCategory =
                    validationTriggered &&
                    draft.selected &&
                    !draft.category.trim();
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
                            aria-label={`Tanggal item nota ${idx + 1}`}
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
                            aria-label={`Status pembayaran item nota ${idx + 1}`}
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
                              onSendToForm(
                                draft,
                                attachReceiptPhoto && compressedReceiptUrl
                                  ? compressedReceiptUrl
                                  : undefined
                              );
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
                            aria-label={`Hapus item nota ${draft.itemName || idx + 1}`}
                            className="min-h-10 min-w-10 p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 inline-flex items-center justify-center cursor-pointer"
                            title="Hapus baris ini"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Uraian Barang / Pekerjaan
                          </label>
                          <input
                            type="text"
                            value={draft.itemName}
                            placeholder="Nama barang di nota..."
                            onChange={(e) => {
                              const nextName = e.target.value;
                              updateDraft(draft.tempId, {
                                itemName: nextName,
                                suggestedCategory: suggestCategoryForItem(
                                  nextName,
                                  availableCategories
                                ),
                              });
                            }}
                            className="w-full glass-input rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Kategori Pos Biaya{" "}
                            <span className="text-rose-400">*</span>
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
                              const nextPrice =
                                parseInt(e.target.value, 10) || 0;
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
                            placeholder="Nama toko..."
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
              disabled={selectedDrafts.length === 0 || isLoading || isScanning}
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
