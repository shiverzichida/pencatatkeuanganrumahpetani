"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  BellRing,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Save,
  X,
} from "lucide-react";
import {
  BrowserNotificationPermission,
  DEFAULT_REMINDER_SETTINGS,
  ReminderFrequency,
  ReminderSettings,
  buildGoogleCalendarUrl,
  downloadReminderIcs,
  getNextReminderLabel,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  sendBrowserNotification,
} from "@/lib/reminder";

interface ReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ReminderSettings;
  onSaveSettings: (next: ReminderSettings) => void;
  todayExpenseCount: number;
  onShowToast?: (message: string, type?: "success" | "info" | "error") => void;
}

const QUICK_TIMES = ["12:00", "17:00", "20:00", "21:00"] as const;

const DAY_CHIPS: { day: number; label: string }[] = [
  { day: 0, label: "Min" },
  { day: 1, label: "Sen" },
  { day: 2, label: "Sel" },
  { day: 3, label: "Rab" },
  { day: 4, label: "Kam" },
  { day: 5, label: "Jum" },
  { day: 6, label: "Sab" },
];

export const ReminderModal: React.FC<ReminderModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  todayExpenseCount,
  onShowToast,
}) => {
  const [draft, setDraft] = useState<ReminderSettings>(settings);
  const [permission, setPermission] =
    useState<BrowserNotificationPermission>("default");
  const [notifFeedback, setNotifFeedback] = useState<{
    text: string;
    ok: boolean;
  } | null>(null);
  const [appUrl, setAppUrl] = useState<string>("");

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      setDraft(settings);
      setPermission(getNotificationPermissionStatus());
      setNotifFeedback(null);
      setAppUrl(typeof window !== "undefined" ? window.location.origin : "");
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, settings, onClose]);

  if (!isOpen) return null;

  const handleToggleDay = (day: number) => {
    const exists = draft.daysOfWeek.includes(day);
    if (exists && draft.daysOfWeek.length === 1) {
      return; // Pertahankan minimal 1 hari aktif
    }
    const nextDays = exists
      ? draft.daysOfWeek.filter((d) => d !== day)
      : [...draft.daysOfWeek, day].sort((a, b) => a - b);
    setDraft({ ...draft, daysOfWeek: nextDays });
  };

  const handleRequestPermission = async () => {
    const nextPerm = await requestNotificationPermission();
    setPermission(nextPerm);
    if (nextPerm === "granted") {
      setNotifFeedback({
        text: "Izin notifikasi aktif. Anda bisa tes notifikasi sekarang.",
        ok: true,
      });
    } else if (nextPerm === "denied") {
      setNotifFeedback({
        text: "Izin notifikasi diblokir browser. Aktifkan melalui pengaturan situs di ikon gembok address bar.",
        ok: false,
      });
    } else {
      setNotifFeedback({
        text: "Izin notifikasi belum diberikan.",
        ok: false,
      });
    }
  };

  const handleTestNotification = async () => {
    let currentPerm = getNotificationPermissionStatus();
    if (currentPerm === "default") {
      currentPerm = await requestNotificationPermission();
      setPermission(currentPerm);
    }
    if (currentPerm !== "granted") {
      setNotifFeedback({
        text:
          currentPerm === "denied"
            ? "Notifikasi diblokir oleh browser. Gunakan kalender HP atau buka izin notifikasi di pengaturan browser."
            : "Izinkan notifikasi browser terlebih dahulu untuk mencoba tes notifikasi.",
        ok: false,
      });
      return;
    }

    const res = await sendBrowserNotification(
      "Tes Pengingat Catat Keuangan",
      draft.note.trim() || DEFAULT_REMINDER_SETTINGS.note
    );
    if (res.ok) {
      setNotifFeedback({
        text: "Notifikasi percobaan berhasil dikirim.",
        ok: true,
      });
    } else {
      setNotifFeedback({
        text: res.error || "Gagal mengirim notifikasi percobaan.",
        ok: false,
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const scheduleChanged =
      draft.enabled !== settings.enabled ||
      draft.time !== settings.time ||
      draft.frequency !== settings.frequency ||
      draft.daysOfWeek.join(",") !== settings.daysOfWeek.join(",");

    const normalized: ReminderSettings = {
      ...draft,
      note: draft.note.trim() || DEFAULT_REMINDER_SETTINGS.note,
      lastDismissedDate: scheduleChanged ? null : draft.lastDismissedDate,
      snoozedUntil: scheduleChanged ? null : draft.snoozedUntil,
      lastNotifiedDate:
        draft.time !== settings.time ? null : draft.lastNotifiedDate,
    };

    onSaveSettings(normalized);
    onShowToast?.(
      normalized.enabled
        ? `Pengingat catat keuangan aktif (${getNextReminderLabel(normalized)}).`
        : "Pengingat catat keuangan dimatikan.",
      normalized.enabled ? "success" : "info"
    );
    onClose();
  };

  const nextReminderText = getNextReminderLabel(draft);
  const googleCalUrl = buildGoogleCalendarUrl(draft, appUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-xl max-h-[90vh] rounded-2xl border border-white/10 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="reminder-modal-title"
                className="text-base sm:text-lg font-bold text-white"
              >
                Pengingat Catat Keuangan
              </h2>
              <p className="text-xs text-slate-400">
                Atur jadwal pengingat rutin agar semua pengeluaran tercatat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan pengingat"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
          {/* Status Hari Ini */}
          <div className="glass-panel-subtle rounded-xl p-3.5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${
                  todayExpenseCount > 0 ? "text-emerald-400" : "text-amber-400"
                }`}
              />
              <span className="text-slate-200 font-medium">
                {todayExpenseCount > 0
                  ? `Hari ini sudah ada ${todayExpenseCount} transaksi tercatat.`
                  : "Belum ada transaksi tercatat hari ini."}
              </span>
            </div>
            {draft.enabled && (
              <span className="text-[11px] font-bold text-emerald-400 shrink-0">
                Berikutnya: {nextReminderText}
              </span>
            )}
          </div>

          {/* Toggle Aktifkan */}
          <div className="glass-panel-subtle rounded-xl p-3.5 border border-white/10 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">
                Aktifkan Pengingat Otomatis
              </p>
              <p className="text-xs text-slate-400">
                Tampilkan banner dan notifikasi saat jam pengingat tiba
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enabled}
              aria-label="Aktifkan pengingat otomatis"
              onClick={() => setDraft({ ...draft, enabled: !draft.enabled })}
              className={`min-h-11 px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                draft.enabled
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
              }`}
            >
              {draft.enabled ? "Aktif" : "Nonaktif"}
            </button>
          </div>

          {/* Jam Pengingat */}
          <div className="space-y-2">
            <label
              htmlFor="reminder-time"
              className="text-xs font-semibold text-slate-200 flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              Waktu Pengingat
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="reminder-time"
                type="time"
                value={draft.time}
                onChange={(e) =>
                  setDraft({ ...draft, time: e.target.value || "20:00" })
                }
                className="glass-input rounded-xl px-3 py-2 text-sm font-mono font-bold"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TIMES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDraft({ ...draft, time: preset })}
                    className={`min-h-10 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      draft.time === preset
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                        : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Jadwal Hari */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-200 block">
              Jadwal Hari
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "daily", label: "Setiap Hari" },
                  { id: "weekdays", label: "Senin - Sabtu" },
                  { id: "custom", label: "Pilih Hari" },
                ] as { id: ReminderFrequency; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, frequency: opt.id })}
                  className={`min-h-11 px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    draft.frequency === opt.id
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {draft.frequency === "custom" && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {DAY_CHIPS.map((chip) => {
                  const active = draft.daysOfWeek.includes(chip.day);
                  return (
                    <button
                      key={chip.day}
                      type="button"
                      onClick={() => handleToggleDay(chip.day)}
                      aria-pressed={active}
                      className={`min-h-10 min-w-11 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? "bg-emerald-500 text-slate-950 border-emerald-400"
                          : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Opsi Pintar */}
          <label className="flex items-start gap-2.5 glass-panel-subtle rounded-xl p-3 border border-white/10 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.onlyIfNoEntryToday}
              onChange={(e) =>
                setDraft({ ...draft, onlyIfNoEntryToday: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 accent-emerald-500"
            />
            <span className="text-xs text-slate-200 leading-relaxed">
              <strong className="text-white block">
                Hanya ingatkan jika hari ini belum ada transaksi
              </strong>
              Jika sudah mencatat minimal 1 pengeluaran di tanggal hari ini,
              pengingat otomatis dilewati.
            </span>
          </label>

          {/* Pesan Pengingat */}
          <div className="space-y-1.5">
            <label
              htmlFor="reminder-note"
              className="text-xs font-semibold text-slate-200 block"
            >
              Pesan Pengingat
            </label>
            <input
              id="reminder-note"
              type="text"
              maxLength={120}
              value={draft.note}
              onChange={(e) => setDraft({ ...draft, note: e.target.value })}
              placeholder={DEFAULT_REMINDER_SETTINGS.note}
              className="w-full glass-input rounded-xl px-3 py-2.5 text-xs sm:text-sm"
            />
          </div>

          {/* Notifikasi Browser */}
          <div className="glass-panel-subtle rounded-xl p-3.5 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">
                  Notifikasi Browser / HP
                </span>
              </div>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                  permission === "granted"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                    : permission === "denied"
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                    : "bg-slate-800 text-slate-300 border-slate-700"
                }`}
              >
                {permission === "granted"
                  ? "Aktif"
                  : permission === "denied"
                  ? "Diblokir Browser"
                  : permission === "unsupported"
                  ? "Tidak Didukung"
                  : "Belum Diizinkan"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {permission === "default" && (
                <button
                  type="button"
                  onClick={handleRequestPermission}
                  className="min-h-10 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold cursor-pointer"
                >
                  Izinkan Notifikasi
                </button>
              )}
              <button
                type="button"
                onClick={handleTestNotification}
                disabled={permission === "unsupported"}
                className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Tes Notifikasi
              </button>
            </div>

            {notifFeedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  notifFeedback.ok ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {notifFeedback.text}
              </p>
            )}

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Notifikasi browser muncul saat aplikasi atau browser terbuka. Untuk
              alarm rutin meski browser tertutup, tambahkan jadwal ke kalender
              HP di bawah ini.
            </p>
          </div>

          {/* Kalender HP */}
          <div className="glass-panel-subtle rounded-xl p-3.5 border border-white/10 space-y-2.5">
            <div className="flex items-center gap-2">
              <CalendarPlus className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-white">
                Alarm Kalender HP (Aktif walau browser ditutup)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadReminderIcs(draft, appUrl)}
                className="min-h-11 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                Download Kalender (.ics)
              </button>
              <a
                href={googleCalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-11 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Tambahkan ke Google Calendar
              </a>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-11 px-5 py-2.5 text-xs font-bold bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 rounded-xl shadow-lg transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Simpan Pengingat
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
