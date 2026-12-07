"use client";

import React from "react";
import {
  Bell,
  Calculator,
  Camera,
  Check,
  ChevronRight,
  ClipboardList,
  Cloud,
  Download,
  FolderKanban,
  Layers,
  MessageSquareText,
  Moon,
  Palette,
  RefreshCw,
  Sun,
  LogIn,
  LogOut,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { ProjectFinancialMetrics } from "@/lib/projectMetrics";
import { ReminderSettings } from "@/lib/reminder";
import { AppColorPalette, PALETTE_PRESETS } from "@/lib/categoryColors";
import { AuthSessionUser } from "@/lib/authAccounts";
import { formatRupiah } from "@/lib/utils";

interface AccountSectionProps {
  metrics: ProjectFinancialMetrics;
  syncStatus: "synced" | "local" | "syncing" | "error";
  isLoading: boolean;
  theme: "dark" | "light";
  colorPalette: AppColorPalette;
  categoryCount: number;
  reminderSettings: ReminderSettings;
  currentUser?: AuthSessionUser | null;
  onOpenLogin?: () => void;
  onLogout?: () => void;
  onRefreshSync: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  onSelectColorPalette: (palette: AppColorPalette) => void;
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
  colorPalette,
  categoryCount,
  reminderSettings,
  currentUser = null,
  onOpenLogin,
  onLogout,
  onRefreshSync,
  onOpenSettings,
  onToggleTheme,
  onSelectColorPalette,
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
      bg: "var(--tile-mint-bg)",
      color: "var(--tile-mint-text)",
    },
    syncing: {
      label: "Sinkron...",
      bg: "var(--tile-gold-bg)",
      color: "var(--tile-gold-text)",
    },
    error: {
      label: "Gagal Sinkron",
      bg: "var(--tile-rose-bg)",
      color: "var(--tile-rose-text)",
    },
    local: {
      label: "Mode Lokal",
      bg: "var(--tile-lavender-bg)",
      color: "var(--tile-lavender-text)",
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
          Profil proyek, tema warna, alat bantu, dan pengaturan aplikasi
        </p>
      </div>

      {/* Desktop 2-Column Layout: Profile & Theme (Left) + Tools & Settings (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          {/* Project Profile Card */}
          <section
        aria-label="Profil Proyek"
        className="dash-hero-emerald rounded-3xl p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span
              className="hero-fg inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-none"
              style={{
                backgroundColor: "var(--hero-pill-bg)",
                border: "1px solid var(--hero-pill-border)",
                color: "var(--hero-text)",
              }}
            >
              RAB 2 Lantai
            </span>
            <h3
              className="hero-fg mt-2 text-lg font-bold tracking-[-0.015em] leading-snug"
              style={{ color: "var(--hero-text)" }}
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
              className="hero-fg mt-0.5 text-xs sm:text-sm font-semibold num-tabular truncate"
              style={{ color: "var(--hero-text)" }}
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
              className="hero-fg mt-0.5 text-xs sm:text-sm font-semibold num-tabular truncate"
              style={{ color: "var(--hero-text)" }}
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
              className="hero-fg mt-0.5 text-xs sm:text-sm font-semibold num-tabular truncate"
              style={{ color: "var(--hero-text)" }}
            >
              {formatRupiah(contractorMetric.contractValue)}
            </p>
          </div>
        </div>
      </section>

      {/* Tema Warna Aplikasi (Threads-style Theme Picker) */}
      <section aria-labelledby="account-palette-title" className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3
            id="account-palette-title"
            className="text-xs font-semibold uppercase tracking-wide inline-flex items-center gap-1.5"
            style={{ color: "var(--text-secondary)" }}
          >
            <Palette className="w-3.5 h-3.5" style={{ color: "var(--emerald-deep)" }} />
            Tema Warna
          </h3>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-3 h-3" /> Mode Terang
              </>
            ) : (
              <>
                <Moon className="w-3 h-3" /> Mode Gelap
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {PALETTE_PRESETS.map((preset) => {
            const isSelected = colorPalette === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectColorPalette(preset.id)}
                className="dash-card rounded-2xl p-3 text-left transition-transform active:scale-[0.98] cursor-pointer relative"
                style={{
                  borderColor: isSelected
                    ? "var(--emerald-deep)"
                    : "var(--border-subtle)",
                  borderWidth: isSelected ? "2px" : "1px",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {preset.swatches.map((hex) => (
                      <span
                        key={hex}
                        aria-hidden="true"
                        className="w-4 h-4 rounded-full border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {isSelected && (
                    <span
                      className="force-white w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--emerald-deep)",
                        color: "#FFFFFF",
                      }}
                    >
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}
                </div>
                <p
                  className="mt-2 text-xs font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  {preset.name}
                </p>
              </button>
            );
          })}
        </div>
      </section>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {/* Status Akun & Hak Akses */}
          <section aria-labelledby="account-auth-title" className="space-y-2">
            <h3
              id="account-auth-title"
              className="text-xs font-semibold uppercase tracking-wide px-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Akun &amp; Hak Akses
            </h3>

            <div className="dash-card rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: currentUser
                      ? "var(--tile-mint-bg)"
                      : "var(--tile-gold-bg)",
                    color: currentUser
                      ? "var(--tile-mint-text)"
                      : "var(--tile-gold-text)",
                  }}
                >
                  {currentUser ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <UserIcon className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p
                    className="text-sm font-semibold truncate"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {currentUser ? `Admin: ${currentUser.name}` : "Mode Tamu (Input Saja)"}
                  </p>
                  <p
                    className="text-xs truncate mt-0.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {currentUser
                      ? currentUser.email
                      : "Bisa lihat ringkasan & tambah pengeluaran baru. Login Admin untuk edit/hapus & Uang Masuk."}
                  </p>
                </div>
              </div>

              {currentUser ? (
                onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border cursor-pointer"
                    style={{
                      backgroundColor: "var(--danger-soft)",
                      borderColor: "var(--danger-border)",
                      color: "var(--danger-text)",
                    }}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Keluar
                  </button>
                )
              ) : (
                onOpenLogin && (
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="force-white shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--emerald-deep)",
                      color: "#FFFFFF",
                    }}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Login Admin
                  </button>
                )
              )}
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
                  backgroundColor: "var(--tile-gold-bg)",
                  color: "var(--tile-gold-text)",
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
                  backgroundColor: "var(--tile-sky-bg)",
                  color: "var(--tile-sky-text)",
                }}
              >
                <Download className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  Laporan Realisasi dan Anggaran (LRA)
                </p>
                <p
                  className="text-xs font-normal truncate mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  Pratinjau, cetak A4 / PDF, atau unduh PNG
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
                  backgroundColor: "var(--tile-lavender-bg)",
                  color: "var(--tile-lavender-text)",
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
                  backgroundColor: "var(--tile-peach-bg)",
                  color: "var(--tile-peach-text)",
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

      {/* Impor & Otomatisasi (Colorful Bento Tiles) */}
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
            className="rounded-2xl p-3.5 flex items-center gap-2.5 text-left cursor-pointer active:opacity-85 border"
            style={{
              backgroundColor: "var(--tile-sky-bg)",
              borderColor: "var(--tile-sky-border)",
            }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--bg-surface)",
                color: "var(--tile-sky-text)",
              }}
            >
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-semibold truncate"
                style={{ color: "var(--tile-sky-text)" }}
              >
                Scan Nota
              </p>
              <p
                className="text-[11px] font-normal truncate"
                style={{ color: "var(--tile-sky-sub)" }}
              >
                Foto &amp; OCR
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenWhatsAppImport}
            className="rounded-2xl p-3.5 flex items-center gap-2.5 text-left cursor-pointer active:opacity-85 border"
            style={{
              backgroundColor: "var(--tile-mint-bg)",
              borderColor: "var(--tile-mint-border)",
            }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--bg-surface)",
                color: "var(--tile-mint-text)",
              }}
            >
              <MessageSquareText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-semibold truncate"
                style={{ color: "var(--tile-mint-text)" }}
              >
                Impor WA
              </p>
              <p
                className="text-[11px] font-normal truncate"
                style={{ color: "var(--tile-mint-sub)" }}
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
                  backgroundColor: "var(--tile-teal-bg)",
                  color: "var(--tile-teal-text)",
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
                  backgroundColor: "var(--tile-rose-bg)",
                  color: "var(--tile-rose-text)",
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
        </div>
      </section>
        </div>
      </div>
    </div>
  );
};
