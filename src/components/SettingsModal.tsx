"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  Save,
  HelpCircle,
  RefreshCw,
  FileSpreadsheet,
  Sun,
  Moon,
  Tags,
  Bell,
  X,
  Database,
} from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  scriptUrl: string;
  onSaveUrl: (url: string) => void;
  syncStatus?: "synced" | "local" | "syncing" | "error";
  isLoading?: boolean;
  onRefreshSync?: () => void;
  theme?: "light" | "dark";
  onToggleTheme?: () => void;
  onOpenCategories?: () => void;
  onOpenReminder?: () => void;
  categoryCount?: number;
  reminderEnabled?: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  scriptUrl,
  onSaveUrl,
  syncStatus = "local",
  isLoading = false,
  onRefreshSync,
  theme = "light",
  onToggleTheme,
  onOpenCategories,
  onOpenReminder,
  categoryCount = 0,
  reminderEnabled = false,
}) => {
  const [urlInput, setUrlInput] = useState(scriptUrl);
  const [activeTab, setActiveTab] = useState<"integrations" | "general">("integrations");

  useEffect(() => {
    if (!isOpen) return;
    const syncTimer = window.setTimeout(() => setUrlInput(scriptUrl), 0);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(syncTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, scriptUrl, onClose]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveUrl(urlInput.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="dash-card rounded-t-3xl sm:rounded-2xl max-w-xl w-full shadow-2xl flex flex-col overflow-hidden max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 flex items-center justify-between border-b"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: "var(--mint-soft)",
                color: "var(--mint-text)",
              }}
            >
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="settings-modal-title"
                className="font-bold text-sm sm:text-base"
                style={{ color: "var(--text-primary)" }}
              >
                Pengaturan
              </h3>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Integrasi Google Sheets &amp; preferensi aplikasi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="p-2 rounded-xl cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Settings Tabs */}
        <div
          className="px-5 pt-3 pb-2 border-b"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div
            className="p-1 rounded-xl grid grid-cols-2 gap-1"
            style={{ backgroundColor: "var(--bg-subtle)" }}
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "integrations"}
              onClick={() => setActiveTab("integrations")}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "integrations" ? "force-white" : ""
              }`}
              style={{
                backgroundColor:
                  activeTab === "integrations" ? "var(--emerald-deep)" : "transparent",
                color:
                  activeTab === "integrations"
                    ? "#FFFFFF"
                    : "var(--text-secondary)",
              }}
            >
              Integrasi
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "general"}
              onClick={() => setActiveTab("general")}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "general" ? "force-white" : ""
              }`}
              style={{
                backgroundColor:
                  activeTab === "general" ? "var(--emerald-deep)" : "transparent",
                color:
                  activeTab === "general"
                    ? "#FFFFFF"
                    : "var(--text-secondary)",
              }}
            >
              Umum
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {activeTab === "integrations" ? (
            <>
              {/* Connection Status & Manual Sync */}
              <div
                className="rounded-2xl p-3.5 flex items-center justify-between gap-3 border"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor:
                        syncStatus === "error"
                          ? "var(--danger-soft)"
                          : syncStatus === "syncing"
                          ? "var(--orange-soft)"
                          : "var(--mint-soft)",
                      color:
                        syncStatus === "error"
                          ? "var(--danger-text)"
                          : syncStatus === "syncing"
                          ? "var(--orange-text)"
                          : "var(--mint-text)",
                    }}
                  >
                    {syncStatus === "local" ? (
                      <Database className="w-4 h-4" />
                    ) : (
                      <FileSpreadsheet className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-xs font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      Google Sheets
                    </p>
                    <p
                      className="text-[11px]"
                      style={{
                        color:
                          syncStatus === "error"
                            ? "var(--danger-text)"
                            : syncStatus === "syncing"
                            ? "var(--orange-text)"
                            : syncStatus === "synced"
                            ? "var(--mint-text)"
                            : "var(--text-muted)",
                      }}
                    >
                      {syncStatus === "synced"
                        ? "Terhubung & tersinkronisasi"
                        : syncStatus === "syncing"
                        ? "Sedang menyinkronkan data..."
                        : syncStatus === "error"
                        ? "Gagal sinkronisasi — cek URL"
                        : "Mode penyimpanan lokal"}
                    </p>
                  </div>
                </div>

                {scriptUrl && onRefreshSync && (
                  <button
                    type="button"
                    onClick={onRefreshSync}
                    disabled={isLoading}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
                    />
                    Sinkronkan
                  </button>
                )}
              </div>

              {/* Input URL */}
              <div className="space-y-1.5">
                <label
                  htmlFor="gas-script-url"
                  className="block text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Google Apps Script Web App URL
                </label>
                <input
                  id="gas-script-url"
                  type="text"
                  placeholder="https://script.google.com/macros/s/.../exec"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="w-full text-xs font-mono glass-input rounded-xl px-3.5 py-2.5 focus:outline-none"
                />
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Bila dikosongkan, data otomatis disimpan di browser Anda (LocalStorage).
                </p>
              </div>

              {/* Panduan 5 Langkah */}
              <div
                className="rounded-2xl p-4 border space-y-2 text-xs"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <div
                  className="flex items-center gap-1.5 font-bold"
                  style={{ color: "var(--mint-text)" }}
                >
                  <HelpCircle className="w-4 h-4" />
                  Cara Pasang di Google Spreadsheet (2 Menit):
                </div>
                <ol
                  className="list-decimal list-inside space-y-1.5 text-[11px] leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <li>
                    Buka Google Sheets Anda &gt; menu{" "}
                    <b style={{ color: "var(--text-primary)" }}>
                      Ekstensi &gt; Apps Script
                    </b>
                    .
                  </li>
                  <li>
                    Buka file{" "}
                    <code style={{ color: "var(--mint-text)" }}>
                      google-apps-script.js
                    </code>{" "}
                    di folder proyek ini,{" "}
                    <b style={{ color: "var(--text-primary)" }}>Copy</b> dan{" "}
                    <b style={{ color: "var(--text-primary)" }}>Paste</b> ke Apps
                    Script.
                  </li>
                  <li>
                    Klik tombol{" "}
                    <b style={{ color: "var(--text-primary)" }}>
                      Terapkan (Deploy) &gt; Penerapan baru (New deployment)
                    </b>
                    .
                  </li>
                  <li>
                    Pilih tipe{" "}
                    <b style={{ color: "var(--text-primary)" }}>
                      Aplikasi Web (Web App)
                    </b>
                    , pada akses pilih{" "}
                    <b style={{ color: "var(--mint-text)" }}>
                      Siapa saja (Anyone)
                    </b>
                    .
                  </li>
                  <li>
                    Klik <b style={{ color: "var(--text-primary)" }}>Deploy</b>, lalu
                    salin link URL yang berakhiran{" "}
                    <code style={{ color: "var(--mint-text)" }}>/exec</code> ke kolom
                    di atas.
                  </li>
                </ol>
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              {/* Theme Switch */}
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="w-full rounded-2xl p-3.5 flex items-center justify-between gap-3 border text-left cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: "var(--mint-soft)",
                        color: "var(--mint-text)",
                      }}
                    >
                      {theme === "light" ? (
                        <Sun className="w-4 h-4" />
                      ) : (
                        <Moon className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <p
                        className="text-xs font-bold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        Tampilan Aplikasi
                      </p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        Saat ini: {theme === "light" ? "Mode Terang (Sage)" : "Mode Gelap"}
                      </p>
                    </div>
                  </div>
                  <span
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    Ubah
                  </span>
                </button>
              )}

              {/* Manage Categories */}
              {onOpenCategories && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCategories();
                  }}
                  className="w-full rounded-2xl p-3.5 flex items-center justify-between gap-3 border text-left cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: "var(--sage-soft)",
                        color: "var(--sage)",
                      }}
                    >
                      <Tags className="w-4 h-4" />
                    </div>
                    <div>
                      <p
                        className="text-xs font-bold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        Kelola Kategori Biaya
                      </p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {categoryCount} kategori aktif
                      </p>
                    </div>
                  </div>
                  <span
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    Buka
                  </span>
                </button>
              )}

              {/* Reminder */}
              {onOpenReminder && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenReminder();
                  }}
                  className="w-full rounded-2xl p-3.5 flex items-center justify-between gap-3 border text-left cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: "var(--orange-soft)",
                        color: "var(--orange-text)",
                      }}
                    >
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <p
                        className="text-xs font-bold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        Pengingat Catat Keuangan
                      </p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {reminderEnabled ? "Pengingat harian aktif" : "Pengingat nonaktif"}
                      </p>
                    </div>
                  </div>
                  <span
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    Atur
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-5 py-3.5 border-t flex items-center justify-end gap-2.5"
          style={{
            borderColor: "var(--border-subtle)",
            paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            Tutup
          </button>
          {activeTab === "integrations" && (
            <button
              type="button"
              onClick={handleSave}
              className="force-white px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: "var(--mint)",
                color: "#ffffff",
              }}
            >
              <Save className="w-3.5 h-3.5" />
              Simpan URL
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
