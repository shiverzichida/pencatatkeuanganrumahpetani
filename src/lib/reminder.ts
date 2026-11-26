import { getTodayDateInput } from "./utils";

export const REMINDER_STORAGE_KEY = "finance_reminder_settings";

export type ReminderFrequency = "daily" | "weekdays" | "custom";

export interface ReminderSettings {
  enabled: boolean;
  time: string; // "HH:mm"
  frequency: ReminderFrequency;
  daysOfWeek: number[]; // 0=Min .. 6=Sab
  onlyIfNoEntryToday: boolean;
  note: string;
  snoozedUntil: string | null;
  lastNotifiedDate: string | null;
  lastDismissedDate: string | null;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  time: "20:00",
  frequency: "daily",
  daysOfWeek: [1, 2, 3, 4, 5, 6],
  onlyIfNoEntryToday: true,
  note: "Waktunya catat pengeluaran bangun rumah hari ini.",
  snoozedUntil: null,
  lastNotifiedDate: null,
  lastDismissedDate: null,
};

const WEEKDAY_NAMES_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

const ICS_DAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function parseReminderTime(timeStr: string): { hour: number; minute: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec((timeStr || "").trim());
  if (!match) return { hour: 20, minute: 0 };
  const hour = Math.min(23, Math.max(0, Number(match[1])));
  const minute = Math.min(59, Math.max(0, Number(match[2])));
  return { hour, minute };
}

export function loadReminderSettings(): ReminderSettings {
  if (typeof window === "undefined") return { ...DEFAULT_REMINDER_SETTINGS };
  try {
    const raw = localStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_REMINDER_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ReminderSettings> | null;
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_REMINDER_SETTINGS };
    }

    const frequency: ReminderFrequency =
      parsed.frequency === "daily" ||
      parsed.frequency === "weekdays" ||
      parsed.frequency === "custom"
        ? parsed.frequency
        : DEFAULT_REMINDER_SETTINGS.frequency;

    const validDays = Array.isArray(parsed.daysOfWeek)
      ? Array.from(
          new Set(
            parsed.daysOfWeek.filter(
              (d): d is number =>
                typeof d === "number" && Number.isInteger(d) && d >= 0 && d <= 6
            )
          )
        ).sort((a, b) => a - b)
      : [...DEFAULT_REMINDER_SETTINGS.daysOfWeek];

    const time =
      typeof parsed.time === "string" && /^\d{2}:\d{2}$/.test(parsed.time.trim())
        ? parsed.time.trim()
        : DEFAULT_REMINDER_SETTINGS.time;

    return {
      enabled: Boolean(parsed.enabled),
      time,
      frequency,
      daysOfWeek:
        validDays.length > 0 ? validDays : [...DEFAULT_REMINDER_SETTINGS.daysOfWeek],
      onlyIfNoEntryToday:
        typeof parsed.onlyIfNoEntryToday === "boolean"
          ? parsed.onlyIfNoEntryToday
          : DEFAULT_REMINDER_SETTINGS.onlyIfNoEntryToday,
      note:
        typeof parsed.note === "string" && parsed.note.trim()
          ? parsed.note.trim()
          : DEFAULT_REMINDER_SETTINGS.note,
      snoozedUntil: typeof parsed.snoozedUntil === "string" ? parsed.snoozedUntil : null,
      lastNotifiedDate:
        typeof parsed.lastNotifiedDate === "string" ? parsed.lastNotifiedDate : null,
      lastDismissedDate:
        typeof parsed.lastDismissedDate === "string" ? parsed.lastDismissedDate : null,
    };
  } catch {
    return { ...DEFAULT_REMINDER_SETTINGS };
  }
}

export function saveReminderSettings(settings: ReminderSettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error("Gagal menyimpan pengaturan pengingat", err);
  }
}

export function getActiveDays(settings: ReminderSettings): number[] {
  if (settings.frequency === "daily") {
    return [0, 1, 2, 3, 4, 5, 6];
  }
  if (settings.frequency === "weekdays") {
    return [1, 2, 3, 4, 5, 6];
  }
  const unique = Array.from(
    new Set(
      (settings.daysOfWeek || []).filter(
        (d) => Number.isInteger(d) && d >= 0 && d <= 6
      )
    )
  ).sort((a, b) => a - b);
  return unique.length > 0 ? unique : [0, 1, 2, 3, 4, 5, 6];
}

export function isReminderDueNow(
  settings: ReminderSettings,
  hasExpenseToday: boolean,
  now: Date = new Date()
): boolean {
  if (!settings.enabled) return false;

  const activeDays = getActiveDays(settings);
  if (!activeDays.includes(now.getDay())) return false;

  const todayKey = getTodayDateInput(now);
  if (settings.lastDismissedDate === todayKey) return false;

  if (settings.snoozedUntil) {
    const snoozeTs = new Date(settings.snoozedUntil).getTime();
    if (!Number.isNaN(snoozeTs) && snoozeTs > now.getTime()) {
      return false;
    }
  }

  if (settings.onlyIfNoEntryToday && hasExpenseToday) {
    return false;
  }

  const { hour, minute } = parseReminderTime(settings.time);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hour * 60 + minute;
  return nowMinutes >= targetMinutes;
}

function getNextScheduledDate(
  settings: ReminderSettings,
  now: Date = new Date()
): { date: Date; offsetDays: number } {
  const activeDays = getActiveDays(settings);
  const { hour, minute } = parseReminderTime(settings.time);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hour * 60 + minute;

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      hour,
      minute,
      0,
      0
    );
    if (!activeDays.includes(candidate.getDay())) continue;
    if (offset === 0 && nowMinutes >= targetMinutes) continue;
    return { date: candidate, offsetDays: offset };
  }

  const fallback = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    hour,
    minute,
    0,
    0
  );
  return { date: fallback, offsetDays: 1 };
}

export function getNextReminderLabel(
  settings: ReminderSettings,
  now: Date = new Date()
): string {
  const { hour, minute } = parseReminderTime(settings.time);
  const hhmm = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const { date, offsetDays } = getNextScheduledDate(settings, now);
  if (offsetDays === 0) return `Hari ini, ${hhmm}`;
  if (offsetDays === 1) return `Besok, ${hhmm}`;
  return `${WEEKDAY_NAMES_ID[date.getDay()]}, ${hhmm}`;
}

export type BrowserNotificationPermission =
  | "unsupported"
  | "default"
  | "granted"
  | "denied";

export function getNotificationPermissionStatus(): BrowserNotificationPermission {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return getNotificationPermissionStatus();
  }
}

export async function sendBrowserNotification(
  title: string,
  body: string
): Promise<{ ok: boolean; error?: string }> {
  const status = getNotificationPermissionStatus();
  if (status === "unsupported") {
    return { ok: false, error: "Browser ini tidak mendukung notifikasi web." };
  }
  if (status !== "granted") {
    return {
      ok: false,
      error: "Izin notifikasi belum diaktifkan di browser.",
    };
  }

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && "showNotification" in reg) {
        await reg.showNotification(title, {
          body,
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          tag: "catat-keuangan-reminder",
          data: { url: "/?tab=form" },
        });
        return { ok: true };
      }
    }

    new Notification(title, {
      body,
      icon: "/icon-192.png",
      tag: "catat-keuangan-reminder",
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Gagal menampilkan notifikasi.",
    };
  }
}

function formatIcsLocalDateTime(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}${ss}`;
}

function formatIcsUtcStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function buildRrule(settings: ReminderSettings): string {
  const activeDays = getActiveDays(settings);
  if (settings.frequency === "daily" || activeDays.length === 7) {
    return "FREQ=DAILY";
  }
  const byDay = activeDays.map((day) => ICS_DAY_CODES[day]).join(",");
  return `FREQ=WEEKLY;BYDAY=${byDay}`;
}

export function buildReminderIcs(
  settings: ReminderSettings,
  appUrl: string,
  now: Date = new Date()
): string {
  const { date: startDate } = getNextScheduledDate(settings, now);
  const endDate = new Date(startDate.getTime() + 15 * 60 * 1000);
  const noteText = settings.note?.trim() || DEFAULT_REMINDER_SETTINGS.note;
  const cleanUrl = (appUrl || "").trim();
  const description = cleanUrl
    ? `${noteText}\nBuka aplikasi: ${cleanUrl}`
    : noteText;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Catatan Bangun Rumah//Pengingat Keuangan//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:pengingat-keuangan-${startDate.getTime()}@catatanbangun.local`,
    `DTSTAMP:${formatIcsUtcStamp(now)}`,
    `DTSTART:${formatIcsLocalDateTime(startDate)}`,
    `DTEND:${formatIcsLocalDateTime(endDate)}`,
    `RRULE:${buildRrule(settings)}`,
    "SUMMARY:Pengingat Catat Keuangan Rumah",
    `DESCRIPTION:${escapeIcsText(description)}`,
    ...(cleanUrl ? [`URL:${cleanUrl}`] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Pengingat Catat Keuangan Rumah",
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export function downloadReminderIcs(
  settings: ReminderSettings,
  appUrl: string
): void {
  const icsContent = buildReminderIcs(settings, appUrl);
  const blob = new Blob([icsContent], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "pengingat-catat-keuangan.ics";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildGoogleCalendarUrl(
  settings: ReminderSettings,
  appUrl: string,
  now: Date = new Date()
): string {
  const { date: startDate } = getNextScheduledDate(settings, now);
  const endDate = new Date(startDate.getTime() + 15 * 60 * 1000);
  const noteText = settings.note?.trim() || DEFAULT_REMINDER_SETTINGS.note;
  const cleanUrl = (appUrl || "").trim();
  const details = cleanUrl
    ? `${noteText}\nBuka aplikasi: ${cleanUrl}`
    : noteText;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Pengingat Catat Keuangan Rumah",
    dates: `${formatIcsLocalDateTime(startDate)}/${formatIcsLocalDateTime(endDate)}`,
    details,
    recur: `RRULE:${buildRrule(settings)}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
