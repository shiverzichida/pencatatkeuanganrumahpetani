"use client";

import React from "react";
import {
  Bell,
  Calculator,
  Camera,
  ChevronRight,
  ClipboardList,
  Cloud,
  Download,
  FolderKanban,
  Layers,
  MessageSquareText,
  Moon,
  RefreshCw,
  Sun,
} from "lucide-react";
import { ProjectFinancialMetrics } from "@/lib/projectMetrics";
import { ReminderSettings } from "@/lib/reminder";
import { formatRupiah } from "@/lib/utils";

interface AccountSectionProps {
  metrics: ProjectFinancialMetrics;
  syncStatus: "synced" | "local" | "syncing" | "error";
  isLoading: boolean;
  theme: "dark" | "light";
  categoryCount: number;
  reminderSettings: ReminderSettings;
  onRefreshSync: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  onOpenCategories: () => void;
  onOpenReminder: () => void;
  onOpenLaborRecap: () => void;
  onOpenProjectRecapPrint: () => void;
  onOpenBudgetBreakdown: () => void;
  onOpenCalculator: () => void;
  onOpenReceiptImport: () => void;
  onOpenWhatsAppImport: () => void;
}

export const AccountSection: React.FC<AccountSectionProps> = ({
  metrics,
  syncStatus,
  isLoading,
  theme,
  categoryCount,
  reminderSettings,
  onRefreshSync,
  onOpenSettings,
  onToggleTheme,
  onOpenCategories,
  onOpenReminder,
  onOpenLaborRecap,
  onOpenProjectRecapPrint,
  onOpenBudgetBreakdown,
  onOpenCalculator,
  onOpenReceiptImport,
  onOpenWhatsAppImport,
}) => {
  const { approvedBudget, pessimisticBudget, contractorMetric } = metrics;

  const syncMeta = {
    synced: {
      label: "Terhubung",
      bg: "var(--emerald-soft)",
      color: "var(--emerald-text)",
    },
    syncing: {
      label: "Sinkron...",
      bg: "var(--amber-soft)",
      color: "var(--amber-text)",
    },
    error: {
      label: "Gagal Sinkron",
      bg: "var(--danger-soft)",
      color: "var(--danger-text)",
    },
    local: {
      label: "Mode Lokal",
      bg: "var(--bg-subtle)",
      color: "var(--text-secondary)",
    },
  }[syncStatus];

  return (
    <div className="space-y-4">
      {/* Page Title */}
      <div className="px-0.5">
        <h2
          className="text-lg font-bold tracking-[-0.015em] leading-snug"
          style={{ color: "var(--text-primary)" }}
        >
          Akun &amp; Proyek
        </h2>
        <p
          className="text-xs font-normal mt-0.5 leading-snug"
          style={{ color: "var(--text-muted)" }}
        >
          Profil proyek, alat bantu, impor data, dan pengaturan aplikasi
        </p>
      </div>

      {/* Project Profile Card (Deep Emerald Focal Card) */}
      <section
        aria-label="Profil Proyek"
        className="dash-hero-emerald rounded-2xl p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span
              className="force-white inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-none"
              style={{
                backgroundColor: "var(--hero-pill-bg)",
                border: "1px solid var(--hero-pill-border)",
                color: "#FFFFFF",
              }}
            >
              RAB 2 Lantai
            </span>
            <h3
              className="force-white mt-2 text-lg font-bold tracking-[-0.015em] leading-snug"
              style={{ color: "#FFFFFF" }}
            >
              Bangun Rumah Nahel
            </h3>
            <p
              className="text-xs font-normal mt-0.5 leading-snug"
              style={{ color: "var(--hero-subtext)" }}
            >
              Jl. Petani Gg. Ibrahim, Pontianak • 1 Lt (37,5 m²) + 2 Lt (80 m²)
            </p>
          </div>
        </div>

        <div
          className="pt-3 border-t grid grid-cols-3 gap-2"
          style={{ borderColor: "var(--hero-divider)" }}
        >
          <div className="min-w-0">
            <p
              className="text-[11px] font-normal truncate"
              style={{ color: "var(--hero-subtext)" }}
            >
              Anggaran RAB
            </p>
            <p
              className="force-white mt-0.5 text-xs sm:text-sm font-semibold num-tabular truncate"
              style={{ color: "#FFFFFF" }}
            >
              {formatRupiah(approvedBudget)}
            </p>
          </div>

          <div className="min-w-0">
            <p
              className="text-[11px] font-normal truncate"
              style={{ color: "var(--hero-subtext)" }}
            >
              Batas Pesimis
            </p>
            <p
              className="force-white mt-0.5 text-xs sm:text-sm font-semibold num-tabular truncate"
              style={{ color: "#FFFFFF" }}
            >
              {formatRupiah(pessimisticBudget)}
            </p>
          </div>

          <div className="min-w-0 text-right">
            <p
              className="text-[11px] font-normal truncate"
              style={{ color: "var(--hero-subtext)" }}
            >
              Kontrak Tukang
            </p>
            <p
              className="force-white mt-0.5 text-xs sm:text-sm font-semibold num-tabular truncate"
              style={{ color: "#FFFFFF" }}
            >
              {formatRupiah(contractorMetric.contractValue)}
            </p>
          </div>
        </div>
      </section>

      {/* Proyek & Laporan */}
      <section aria-labelledby="account-project-tools-title" className="space-y-2">
        <h3
          id="account-project-tools-title"
          className="text-xs font-semibold uppercase tracking-wide px-1"
          style={{ color: "var(--text-secondary)" }}
        >
          Proyek &amp; Laporan
        </h3>

        <div
          className="dash-card rounded-2xl overflow-hidden divide-y"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <button
            type="button"
            onClick={onOpenLaborRecap}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer active:opacity-80"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--amber-soft)",
                  color: "var(--amber-text)",
                }}
              >
                <ClipboardList className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  Rekap Mingguan Tukang (KJ)
                </p>
                <p
                  className="text-xs font-normal num-tabular truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  {contractorMetric.weeksRecorded} pekan • Terbayar{" "}
                  {formatRupiah(contractorMetric.paidAmount)}
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </button>

          <button
            type="button"
            onClick={onOpenProjectRecapPrint}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer active:opacity-80"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--emerald-soft)",
                  color: "var(--emerald-text)",
                }}
              >
                <Download className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  Rekapitulasi Keuangan (PNG / PDF)
                </p>
                <p
                  className="text-xs font-normal truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  Pratinjau, cetak A4, atau unduh gambar rekap
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </button>

          <button
            type="button"
            onClick={onOpenBudgetBreakdown}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer active:opacity-80"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--bg-sage)",
                  color: "var(--emerald-text)",
                }}
              >
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  Rincian Budget RAB
                </p>
                <p
                  className="text-xs font-normal truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  Perbandingan target RAB &amp; realisasi tiap pos
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </button>

          <button
            type="button"
            onClick={onOpenCalculator}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer active:opacity-80"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <Calculator className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  Kalkulator Material
                </p>
                <p
                  className="text-xs font-normal truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  Estimasi cepat kebutuhan bahan bangunan
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </button>
        </div>
      </section>

      {/* Impor & Otomatisasi */}
      <section aria-labelledby="account-import-title" className="space-y-2">
        <h3
          id="account-import-title"
          className="text-xs font-semibold uppercase tracking-wide px-1"
          style={{ color: "var(--text-secondary)" }}
        >
          Impor Cepat
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenReceiptImport}
            className="dash-card rounded-2xl p-3.5 flex items-center gap-2.5 text-left cursor-pointer active:opacity-80"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--emerald-soft)",
                color: "var(--emerald-text)",
              }}
            >
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-semibold truncate"
                style={{ color: "var(--text-primary)" }}
              >
                Scan Nota
              </p>
              <p
                className="text-[11px] font-normal truncate"
                style={{ color: "var(--text-muted)" }}
              >
                Foto &amp; OCR
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenWhatsAppImport}
            className="dash-card rounded-2xl p-3.5 flex items-center gap-2.5 text-left cursor-pointer active:opacity-80"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--bg-sage)",
                color: "var(--emerald-text)",
              }}
            >
              <MessageSquareText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-semibold truncate"
                style={{ color: "var(--text-primary)" }}
              >
                Impor WA
              </p>
              <p
                className="text-[11px] font-normal truncate"
                style={{ color: "var(--text-muted)" }}
              >
                Tempel teks chat
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Pengaturan & Integrasi */}
      <section aria-labelledby="account-settings-title" className="space-y-2">
        <h3
          id="account-settings-title"
          className="text-xs font-semibold uppercase tracking-wide px-1"
          style={{ color: "var(--text-secondary)" }}
        >
          Pengaturan &amp; Integrasi
        </h3>

        <div
          className="dash-card rounded-2xl overflow-hidden divide-y"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {/* Google Sheets Sync */}
          <div
            className="px-4 py-3.5 flex items-center justify-between gap-2.5"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: syncMeta.bg,
                  color: syncMeta.color,
                }}
              >
                <Cloud className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p
                    className="text-[13px] font-semibold truncate"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Google Sheets
                  </p>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none"
                    style={{
                      backgroundColor: syncMeta.bg,
                      color: syncMeta.color,
                    }}
                  >
                    {syncMeta.label}
                  </span>
                </div>
                <p
                  className="text-xs font-normal truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  Atur URL Apps Script &amp; cadangan cloud
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onRefreshSync}
              disabled={isLoading}
              aria-label="Sinkronkan sekarang"
              className="shrink-0 inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold border cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Sinkron</span>
            </button>
          </div>

          {/* Categories */}
          <button
            type="button"
            onClick={onOpenCategories}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer active:opacity-80"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <FolderKanban className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  Kelola Kategori Biaya
                </p>
                <p
                  className="text-xs font-normal num-tabular truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  {categoryCount} kategori aktif
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </button>

          {/* Reminder */}
          <button
            type="button"
            onClick={onOpenReminder}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer active:opacity-80"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: reminderSettings.enabled
                    ? "var(--emerald-soft)"
                    : "var(--bg-subtle)",
                  color: reminderSettings.enabled
                    ? "var(--emerald-text)"
                    : "var(--text-secondary)",
                }}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  Pengingat Catat Keuangan
                </p>
                <p
                  className="text-xs font-normal num-tabular truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  {reminderSettings.enabled
                    ? `Aktif setiap hari pukul ${reminderSettings.time}`
                    : "Belum diaktifkan"}
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </button>

          {/* Theme Switch */}
          <div
            className="px-4 py-3.5 flex items-center justify-between gap-3"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                {theme === "dark" ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  Tampilan Aplikasi
                </p>
                <p
                  className="text-xs font-normal truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  {theme === "dark" ? "Mode Gelap aktif" : "Mode Terang aktif"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold border cursor-pointer"
              style={{
                backgroundColor: "var(--bg-sage)",
                borderColor: "var(--border-strong)",
                color: "var(--emerald-text)",
              }}
            >
              {theme === "dark" ? "Ganti Terang" : "Ganti Gelap"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
