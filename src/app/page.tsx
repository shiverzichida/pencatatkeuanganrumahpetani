"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { ExpenseForm, ExpenseFormPrefill } from "@/components/ExpenseForm";
import { SettingsModal } from "@/components/SettingsModal";
import { MaterialCalculatorModal } from "@/components/MaterialCalculatorModal";
import { LaborWeeklyRecapModal } from "@/components/LaborWeeklyRecapModal";
import { ReceiptModal } from "@/components/ReceiptModal";
import { CategoriesModal } from "@/components/CategoriesModal";
import { BudgetBreakdownModal } from "@/components/BudgetBreakdownModal";
import { IncomeModal } from "@/components/IncomeModal";
import { ReminderModal } from "@/components/ReminderModal";
import { WhatsAppImportModal } from "@/components/WhatsAppImportModal";
import { ReceiptImportModal } from "@/components/ReceiptImportModal";
import { HomeDashboard } from "@/components/HomeDashboard";
import { BottomNav, AppSection, NAV_ITEMS } from "@/components/BottomNav";
import { QuickActionSheet } from "@/components/QuickActionSheet";
import { FinanceSection, FinanceSubTab } from "@/components/FinanceSection";
import { PriceResearchSection } from "@/components/PriceResearchSection";
import { AccountSection } from "@/components/AccountSection";
import { ProjectRecapPrintModal } from "@/components/ProjectRecapPrintModal";
import { LoginModal } from "@/components/LoginModal";
import { AuthSessionUser } from "@/lib/authAccounts";
import {
  ExpenseItem,
  IncomeItem,
  BudgetCategory,
  DEFAULT_BUDGETS,
  INITIAL_EXPENSES,
  CATEGORIES,
} from "@/types/expense";
import {
  DEFAULT_REMINDER_SETTINGS,
  ReminderSettings,
  getNotificationPermissionStatus,
  isReminderDueNow,
  loadReminderSettings,
  saveReminderSettings,
  sendBrowserNotification,
} from "@/lib/reminder";
import { WhatsAppDraftTransaction } from "@/lib/whatsappParser";
import { getDateKey, getTodayDateInput } from "@/lib/utils";
import { computeProjectMetrics, CONTRACTOR_CATEGORY } from "@/lib/projectMetrics";
import { AppColorPalette } from "@/lib/categoryColors";
import {
  normalizeExpenseFromSheet,
  normalizeIncomeFromSheet,
  serializeExpenseForSheet,
  serializeIncomeForSheet,
} from "@/lib/transactionMeta";
import { Home, Settings, CheckCircle2, Bell, Clock, X, Plus, LogIn, ShieldCheck } from "lucide-react";

export const DEFAULT_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwIJPWHwKL36YxZ6mPNo6gS8Rwu_mBOxT5qoB5to0l0AJV4qZLrZWoo4QmbzYxXHRuU_w/exec";

function getRealtimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return "Selamat pagi, Nahel!";
  if (hour >= 11 && hour < 15) return "Selamat siang, Nahel!";
  if (hour >= 15 && hour < 18) return "Selamat sore, Nahel!";
  return "Selamat malam, Nahel!";
}

export default function HomePage() {
  const [expenses, setExpenses] = useState<ExpenseItem[]>(INITIAL_EXPENSES);
  const [budgets, setBudgets] = useState<BudgetCategory[]>(DEFAULT_BUDGETS);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [hiddenCategories, setHiddenCategories] = useState<string[]>([]);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("light");
  const [colorPalette, setColorPalette] = useState<AppColorPalette>("forest");
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [scriptUrl, setScriptUrl] = useState<string>(DEFAULT_SCRIPT_URL);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isCalcOpen, setIsCalcOpen] = useState<boolean>(false);
  const [isLaborRecapOpen, setIsLaborRecapOpen] = useState<boolean>(false);
  const [incomes, setIncomes] = useState<IncomeItem[]>([]);
  const [isIncomeOpen, setIsIncomeOpen] = useState<boolean>(false);
  const [editingIncome, setEditingIncome] = useState<IncomeItem | null>(null);
  const [isBudgetBreakdownOpen, setIsBudgetBreakdownOpen] = useState<boolean>(false);
  const [recapReceiptItem, setRecapReceiptItem] = useState<ExpenseItem | null>(null);
  const [prefillData, setPrefillData] = useState<ExpenseFormPrefill | null>(null);
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>(
    DEFAULT_REMINDER_SETTINGS
  );
  const [isReminderOpen, setIsReminderOpen] = useState<boolean>(false);
  const [isReminderBannerVisible, setIsReminderBannerVisible] = useState<boolean>(false);
  const [isWhatsAppImportOpen, setIsWhatsAppImportOpen] = useState<boolean>(false);
  const [isReceiptImportOpen, setIsReceiptImportOpen] = useState<boolean>(false);
  const [receiptInitialImage, setReceiptInitialImage] = useState<string | null>(null);
  const [todayKey, setTodayKey] = useState<string>("");
  const [greeting, setGreeting] = useState<string>("Halo, Nahel!");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<"synced" | "local" | "syncing" | "error">(
    "syncing"
  );
  const [toast, setToast] = useState<{
    message: string;
    type?: "success" | "info" | "error";
  } | null>(null);

  // Unified Navigation State
  const [activeSection, setActiveSection] = useState<AppSection>("dashboard");
  const [financeSubTab, setFinanceSubTab] = useState<FinanceSubTab>("expenses");
  const [isProjectRecapPrintOpen, setIsProjectRecapPrintOpen] = useState<boolean>(false);
  const [transactionStatusFilter, setTransactionStatusFilter] = useState<
    "ALL" | "Lunas" | "Bon"
  >("ALL");
  const [transactionSearchTerm, setTransactionSearchTerm] = useState<string>("");
  const [transactionCategoryFilter, setTransactionCategoryFilter] =
    useState<string>("ALL");
  const [transactionDateFrom, setTransactionDateFrom] = useState<string>("");
  const [transactionDateTo, setTransactionDateTo] = useState<string>("");
  const [filterTrigger, setFilterTrigger] = useState<number>(0);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState<boolean>(false);
  const [isExpenseFormOpen, setIsExpenseFormOpen] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<AuthSessionUser | null>(null);
  const [authConfigured, setAuthConfigured] = useState<boolean>(true);
  const [isLoginOpen, setIsLoginOpen] = useState<boolean>(false);
  const [loginPromptReason, setLoginPromptReason] = useState<string | null>(null);

  const isAdmin = currentUser !== null;

  const openLoginModal = useCallback((reason: string | null = null) => {
    setLoginPromptReason(reason);
    setIsLoginOpen(true);
  }, []);

  const requireAdmin = useCallback(
    (reason: string, action: () => void) => {
      if (isAdmin) {
        action();
        return;
      }
      openLoginModal(reason);
    },
    [isAdmin, openLoginModal]
  );

  const showToast = (
    message: string,
    type: "success" | "info" | "error" = "success"
  ) => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  const openExpenseForm = useCallback((prefill?: ExpenseFormPrefill | null) => {
    setEditingExpense(null);
    if (prefill !== undefined) {
      setPrefillData(prefill);
    } else {
      setPrefillData(null);
    }
    setIsExpenseFormOpen(true);
  }, []);

  const closeExpenseForm = useCallback(() => {
    setIsExpenseFormOpen(false);
    setEditingExpense(null);
    setPrefillData(null);
  }, []);

  const fetchSpreadsheetData = useCallback(async (url: string) => {
    if (!url) return;
    setIsLoading(true);
    setSyncStatus("syncing");
    try {
      const res = await fetch(`/api/sheets?scriptUrl=${encodeURIComponent(url)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.status === "success" && Array.isArray(json.incomes)) {
        const normalizedIncomes: IncomeItem[] = json.incomes.map((inc: IncomeItem) =>
          normalizeIncomeFromSheet(inc)
        );
        setIncomes(normalizedIncomes);
        localStorage.setItem("local_incomes", JSON.stringify(normalizedIncomes));
      }
      if (json.status === "success" && Array.isArray(json.data) && json.data.length > 0) {
        const normalizedExpenses: ExpenseItem[] = json.data.map((item: ExpenseItem) =>
          normalizeExpenseFromSheet(item)
        );

        setExpenses(normalizedExpenses);
        localStorage.setItem("local_expenses", JSON.stringify(normalizedExpenses));
        if (Array.isArray(json.budgets) && json.budgets.length > 0) {
          setBudgets(json.budgets);
          localStorage.setItem("local_budgets", JSON.stringify(json.budgets));
        }

        const sheetCategories = new Set<string>();
        json.data.forEach((item: ExpenseItem) => {
          if (item.category && typeof item.category === "string" && item.category.trim()) {
            sheetCategories.add(item.category.trim());
          }
        });
        if (Array.isArray(json.budgets)) {
          json.budgets.forEach((b: { category: string }) => {
            if (b.category && typeof b.category === "string" && b.category.trim()) {
              sheetCategories.add(b.category.trim());
            }
          });
        }

        setCustomCategories((prev) => {
          const nonDefaultSheetCats = Array.from(sheetCategories).filter(
            (c) => !CATEGORIES.includes(c as (typeof CATEGORIES)[number])
          );
          const combined = Array.from(new Set([...prev, ...nonDefaultSheetCats]));
          localStorage.setItem("custom_categories", JSON.stringify(combined));
          return combined;
        });

        setSyncStatus("synced");
      } else {
        setSyncStatus("synced");
      }
    } catch (err) {
      console.error("Gagal sinkronisasi dengan Google Spreadsheet", err);
      setSyncStatus("error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load initial settings & local data
  useEffect(() => {
    const savedTheme = localStorage.getItem("app_theme");
    const savedPalette = localStorage.getItem("app_color_palette");
    const savedCategoriesRaw = localStorage.getItem("custom_categories");
    const savedHiddenRaw = localStorage.getItem("hidden_categories");
    const loadedReminder = loadReminderSettings();
    const initialToday = getTodayDateInput();
    const params = new URLSearchParams(window.location.search);
    const shouldOpenFormTab = params.get("tab") === "form";
    const savedUrl = localStorage.getItem("gapps_script_url") || DEFAULT_SCRIPT_URL;
    const savedIncomes = localStorage.getItem("local_incomes");
    const savedBudgets = localStorage.getItem("local_budgets");
    const savedExpenses = localStorage.getItem("local_expenses");

    const initTimer = window.setTimeout(() => {
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
      if (
        savedPalette === "forest" ||
        savedPalette === "violet" ||
        savedPalette === "sunshine" ||
        savedPalette === "blossom"
      ) {
        setColorPalette(savedPalette);
      }
      setReminderSettings(loadedReminder);
      setTodayKey(initialToday);
      if (shouldOpenFormTab) setIsExpenseFormOpen(true);
      setScriptUrl(savedUrl);

      try {
        const savedCategories: unknown = JSON.parse(savedCategoriesRaw || "[]");
        if (Array.isArray(savedCategories)) {
          setCustomCategories(
            savedCategories.filter((value): value is string => typeof value === "string")
          );
        }
        const savedHidden: unknown = JSON.parse(savedHiddenRaw || "[]");
        if (Array.isArray(savedHidden)) {
          setHiddenCategories(
            savedHidden.filter((value): value is string => typeof value === "string")
          );
        }
      } catch (error) {
        console.error("Gagal membaca kategori kustom", error);
      }

      if (savedIncomes) {
        try {
          const parsedIncomes: unknown = JSON.parse(savedIncomes);
          if (Array.isArray(parsedIncomes)) setIncomes(parsedIncomes as IncomeItem[]);
        } catch (e) {
          console.error("Failed to parse local incomes", e);
        }
      }

      if (savedBudgets) {
        try {
          const parsedB: unknown = JSON.parse(savedBudgets);
          if (Array.isArray(parsedB) && parsedB.length > 0)
            setBudgets(parsedB as BudgetCategory[]);
        } catch (e) {
          console.error("Failed to parse local budgets", e);
        }
      }

      if (savedExpenses) {
        try {
          const parsed: unknown = JSON.parse(savedExpenses);
          if (Array.isArray(parsed)) {
            setExpenses(parsed as ExpenseItem[]);
            const extraCats = parsed
              .map((item) =>
                item && typeof item === "object"
                  ? (item as { category?: unknown }).category
                  : undefined
              )
              .filter(
                (c): c is string =>
                  typeof c === "string" &&
                  Boolean(c.trim()) &&
                  !CATEGORIES.includes(c as (typeof CATEGORIES)[number])
              );
            if (extraCats.length > 0) {
              setCustomCategories((prev) => Array.from(new Set([...prev, ...extraCats])));
            }
          }
        } catch (e) {
          console.error("Failed to parse local expenses", e);
        }
      }

      if (savedUrl) {
        fetchSpreadsheetData(savedUrl);
      }

      fetch("/api/auth/session", { cache: "no-store" })
        .then((res) => res.json())
        .then((authData: { authenticated?: boolean; user?: AuthSessionUser | null; authConfigured?: boolean }) => {
          setCurrentUser(authData.authenticated && authData.user ? authData.user : null);
          setAuthConfigured(authData.authConfigured !== false);
        })
        .catch(() => {
          setCurrentUser(null);
        });
    }, 0);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.error("Gagal mendaftarkan service worker", err);
      });
    }

    return () => window.clearTimeout(initTimer);
  }, [fetchSpreadsheetData]);

  // Real-time time-of-day greeting (pagi/siang/sore/malam)
  useEffect(() => {
    const updateGreeting = () => {
      setGreeting(getRealtimeGreeting());
    };
    const initialTimer = window.setTimeout(updateGreeting, 0);
    const intervalId = window.setInterval(updateGreeting, 60000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        updateGreeting();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Close Expense Form modal on Escape
  useEffect(() => {
    if (!isExpenseFormOpen && !editingExpense) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeExpenseForm();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExpenseFormOpen, editingExpense, closeExpenseForm]);

  // Watcher pengingat catat keuangan
  useEffect(() => {
    const checkReminder = () => {
      const currentDayKey = getTodayDateInput();
      const hasExpenseToday = expenses.some(
        (item) => getDateKey(item.date) === currentDayKey
      );
      const due = isReminderDueNow(reminderSettings, hasExpenseToday);
      setIsReminderBannerVisible(due);

      if (
        due &&
        reminderSettings.lastNotifiedDate !== currentDayKey &&
        getNotificationPermissionStatus() === "granted"
      ) {
        sendBrowserNotification(
          "Pengingat Catat Keuangan",
          reminderSettings.note || DEFAULT_REMINDER_SETTINGS.note
        ).then((res) => {
          if (res.ok) {
            const updated: ReminderSettings = {
              ...reminderSettings,
              lastNotifiedDate: currentDayKey,
            };
            setReminderSettings(updated);
            saveReminderSettings(updated);
          }
        });
      }
    };

    const initialTimer = window.setTimeout(checkReminder, 0);
    const intervalId = window.setInterval(checkReminder, 30000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkReminder();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [reminderSettings, expenses]);

  const todayExpenseCount = useMemo(() => {
    if (!todayKey) return 0;
    return expenses.filter((item) => getDateKey(item.date) === todayKey).length;
  }, [expenses, todayKey]);

  const projectMetrics = useMemo(
    () => computeProjectMetrics(expenses, budgets, incomes),
    [expenses, budgets, incomes]
  );

  const handleSaveReminderSettings = (next: ReminderSettings) => {
    setReminderSettings(next);
    saveReminderSettings(next);
  };

  const handleSnoozeReminder = () => {
    const next: ReminderSettings = {
      ...reminderSettings,
      snoozedUntil: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    };
    handleSaveReminderSettings(next);
    setIsReminderBannerVisible(false);
    showToast("Pengingat ditunda 1 jam.", "info");
  };

  const handleDismissReminderToday = () => {
    const next: ReminderSettings = {
      ...reminderSettings,
      lastDismissedDate: getTodayDateInput(),
    };
    handleSaveReminderSettings(next);
    setIsReminderBannerVisible(false);
  };

  const categories = useMemo(() => {
    const hiddenSet = new Set(
      hiddenCategories.map((c) => c.toLocaleLowerCase("id-ID"))
    );
    const set = new Set<string>(CATEGORIES);
    customCategories.forEach((c) => {
      if (c && c.trim()) set.add(c.trim());
    });
    expenses.forEach((e) => {
      if (e.category && e.category.trim()) set.add(e.category.trim());
    });
    budgets.forEach((b) => {
      if (b.category && b.category.trim()) set.add(b.category.trim());
    });
    return Array.from(set)
      .filter((c) => !hiddenSet.has(c.toLocaleLowerCase("id-ID")))
      .sort((a, b) => a.localeCompare(b, "id-ID"));
  }, [customCategories, hiddenCategories, expenses, budgets]);

  const expensesCountByCategory = useMemo(() => {
    return expenses.reduce<Record<string, number>>((acc, item) => {
      if (item.category) acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {});
  }, [expenses]);

  const postToSheetsProxy = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/sheets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scriptUrl,
        ...payload,
      }),
    });
    if (res.status === 401) {
      openLoginModal("Sesi Admin berakhir atau belum login. Silakan login terlebih dahulu.");
      throw new Error("ADMIN_REQUIRED");
    }
    return res;
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    setCurrentUser(null);
    showToast("Keluar ke Mode Tamu.", "info");
    if (scriptUrl) {
      fetchSpreadsheetData(scriptUrl);
    }
  };

  const handleAddCategory = async (name: string) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk menambah kategori.");
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) return;
    const next = Array.from(new Set([...customCategories, trimmed]));
    setCustomCategories(next);
    localStorage.setItem("custom_categories", JSON.stringify(next));
    const nextHidden = hiddenCategories.filter(
      (c) => c.toLocaleLowerCase("id-ID") !== trimmed.toLocaleLowerCase("id-ID")
    );
    if (nextHidden.length !== hiddenCategories.length) {
      setHiddenCategories(nextHidden);
      localStorage.setItem("hidden_categories", JSON.stringify(nextHidden));
    }
    showToast(`✓ Kategori "${trimmed}" berhasil ditambahkan!`);

    if (scriptUrl) {
      try {
        await postToSheetsProxy({ action: "add_category", category: trimmed });
      } catch (err) {
        console.error("Gagal sinkronkan kategori ke Google Spreadsheet", err);
      }
    }
  };

  const handleEditCategory = async (oldName: string, newName: string) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk mengubah kategori.");
      return;
    }
    const trimmedNew = newName.trim().replace(/\s+/g, " ");
    if (!trimmedNew || oldName === trimmedNew) return;

    const nextCustom = Array.from(
      new Set([
        ...customCategories.filter((c) => c !== oldName),
        ...(CATEGORIES.includes(trimmedNew as (typeof CATEGORIES)[number])
          ? []
          : [trimmedNew]),
      ])
    );
    setCustomCategories(nextCustom);
    localStorage.setItem("custom_categories", JSON.stringify(nextCustom));

    const nextHidden = Array.from(
      new Set([
        ...hiddenCategories.filter(
          (c) => c.toLocaleLowerCase("id-ID") !== trimmedNew.toLocaleLowerCase("id-ID")
        ),
        ...(CATEGORIES.includes(oldName as (typeof CATEGORIES)[number])
          ? [oldName]
          : []),
      ])
    );
    setHiddenCategories(nextHidden);
    localStorage.setItem("hidden_categories", JSON.stringify(nextHidden));

    const nextBudgets = budgets.map((b) =>
      b.category === oldName ? { ...b, category: trimmedNew } : b
    );
    setBudgets(nextBudgets);
    localStorage.setItem("local_budgets", JSON.stringify(nextBudgets));

    const affectedExpenses = expenses.filter((e) => e.category === oldName);
    const nextExpenses = expenses.map((e) =>
      e.category === oldName ? { ...e, category: trimmedNew } : e
    );
    setExpenses(nextExpenses);
    localStorage.setItem("local_expenses", JSON.stringify(nextExpenses));

    if (editingExpense && editingExpense.category === oldName) {
      setEditingExpense({ ...editingExpense, category: trimmedNew });
    }

    showToast(`✓ Kategori "${oldName}" diubah menjadi "${trimmedNew}"!`);

    if (scriptUrl) {
      try {
        const res = await postToSheetsProxy({
          action: "edit_category",
          oldCategory: oldName,
          newCategory: trimmedNew,
        });
        const json = await res.json().catch(() => null);
        if (!json || json.status !== "success") {
          await Promise.all(
            affectedExpenses.map((item) => {
              const updatedItem = { ...item, category: trimmedNew };
              const cloudPayload = {
                ...updatedItem,
                notes:
                  updatedItem.paymentStatus === "Bon / Tempo"
                    ? `[BON] ${updatedItem.notes || ""}`.trim()
                    : (updatedItem.notes || "").replace(/\[bon\]\s*/gi, "").trim(),
              };
              return postToSheetsProxy({ action: "edit", data: cloudPayload });
            })
          );
        }
      } catch (err) {
        console.error("Gagal sinkronkan perubahan kategori ke Google Spreadsheet", err);
      }
    }
  };

  const handleRemoveCategory = async (name: string) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk menghapus kategori.");
      return;
    }
    const next = customCategories.filter((c) => c !== name);
    setCustomCategories(next);
    localStorage.setItem("custom_categories", JSON.stringify(next));
    const nextHidden = Array.from(new Set([...hiddenCategories, name]));
    setHiddenCategories(nextHidden);
    localStorage.setItem("hidden_categories", JSON.stringify(nextHidden));

    const nextBudgets = budgets.filter((b) => b.category !== name);
    setBudgets(nextBudgets);
    localStorage.setItem("local_budgets", JSON.stringify(nextBudgets));

    showToast(`Kategori "${name}" dihapus.`, "info");

    if (scriptUrl) {
      try {
        await postToSheetsProxy({ action: "delete_category", category: name });
      } catch (err) {
        console.error("Gagal hapus kategori di Google Spreadsheet", err);
      }
    }
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("app_theme", next);
  };

  const handleSelectColorPalette = (next: AppColorPalette) => {
    setColorPalette(next);
    localStorage.setItem("app_color_palette", next);
  };

  const syncAddedExpenseToSheet = async (expense: ExpenseItem) => {
    if (!scriptUrl) return;
    setIsLoading(true);
    try {
      const cloudPayload = serializeExpenseForSheet(expense);
      await postToSheetsProxy({ action: "add", data: cloudPayload });
      setSyncStatus("synced");
    } catch (err) {
      console.error("Gagal kirim ke Google Spreadsheet", err);
      setSyncStatus("error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddExpense = async (
    newExpData: Omit<ExpenseItem, "id" | "createdAt">
  ) => {
    const newId = "EXP-" + new Date().getTime();
    const newExpense: ExpenseItem = {
      ...newExpData,
      id: newId,
      createdAt: new Date().toISOString(),
    };

    const updated = [newExpense, ...expenses];
    setExpenses(updated);
    localStorage.setItem("local_expenses", JSON.stringify(updated));
    showToast("✓ Pengeluaran baru berhasil disimpan!");
    setIsExpenseFormOpen(false);

    await syncAddedExpenseToSheet(newExpense);
  };

  const handleDuplicateExpense = async (item: ExpenseItem) => {
    const newId = `EXP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const duplicatedExpense: ExpenseItem = {
      ...item,
      ...(item.laborDetails ? { laborDetails: { ...item.laborDetails } } : {}),
      id: newId,
      createdAt: new Date().toISOString(),
    };

    setExpenses((prev) => {
      const updated = [duplicatedExpense, ...prev];
      localStorage.setItem("local_expenses", JSON.stringify(updated));
      return updated;
    });
    showToast(`✓ Transaksi "${item.itemName}" berhasil diduplikat!`);

    await syncAddedExpenseToSheet(duplicatedExpense);
  };

  const handleAddExpensesBatch = async (
    newItems: Omit<ExpenseItem, "id" | "createdAt">[]
  ) => {
    if (newItems.length === 0) return;
    const baseTime = Date.now();
    const createdAt = new Date().toISOString();
    const created: ExpenseItem[] = newItems.map((item, idx) => ({
      ...item,
      id: `EXP-${baseTime}-${idx + 1}`,
      createdAt,
    }));

    const updated = [...created, ...expenses];
    setExpenses(updated);
    localStorage.setItem("local_expenses", JSON.stringify(updated));
    showToast(`✓ ${created.length} transaksi berhasil disimpan!`);

    if (scriptUrl) {
      setIsLoading(true);
      try {
        for (const exp of created) {
          const cloudPayload = serializeExpenseForSheet(exp);
          await postToSheetsProxy({ action: "add", data: cloudPayload });
        }
        setSyncStatus("synced");
      } catch (err) {
        console.error("Gagal kirim batch ke Google Spreadsheet", err);
        setSyncStatus("error");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleUpdateExpense = async (updatedExp: ExpenseItem) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk mengedit transaksi.");
      return;
    }
    const updatedList = expenses.map((item) =>
      item.id === updatedExp.id ? updatedExp : item
    );
    setExpenses(updatedList);
    localStorage.setItem("local_expenses", JSON.stringify(updatedList));
    showToast("✓ Perubahan berhasil disimpan!");

    if (scriptUrl) {
      setIsLoading(true);
      try {
        const cloudPayload = serializeExpenseForSheet(updatedExp);

        const res = await postToSheetsProxy({ action: "edit", data: cloudPayload });
        const resJson = await res.json().catch(() => null);

        if (!resJson || resJson.status === "error" || resJson.status === "not_found") {
          console.warn(
            "Script cloud belum mendukung 'edit' langsung. Menjalankan fallback delete + add..."
          );
          await postToSheetsProxy({ action: "delete", id: updatedExp.id });
          await postToSheetsProxy({ action: "add", data: cloudPayload });
        }
        setSyncStatus("synced");
      } catch (err) {
        console.error("Gagal update di Google Spreadsheet", err);
        setSyncStatus("error");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk menghapus transaksi.");
      return;
    }
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    localStorage.setItem("local_expenses", JSON.stringify(updated));
    showToast("Catatan pengeluaran telah dihapus.", "info");

    if (editingExpense && editingExpense.id === id) {
      setEditingExpense(null);
      setIsExpenseFormOpen(false);
    }

    if (scriptUrl) {
      setIsLoading(true);
      try {
        await postToSheetsProxy({ action: "delete", id });
        setSyncStatus("synced");
      } catch (err) {
        console.error("Gagal hapus di Google Spreadsheet", err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleTogglePaymentStatus = async (item: ExpenseItem) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk mengubah status pembayaran.");
      return;
    }
    const nextStatus: "Lunas" | "Bon / Tempo" =
      item.paymentStatus === "Bon / Tempo" ? "Lunas" : "Bon / Tempo";
    await handleUpdateExpense({
      ...item,
      paymentStatus: nextStatus,
    });
    showToast(`Status diubah jadi: ${nextStatus}`);
  };

  const handleAddIncome = async (
    newIncData: Omit<IncomeItem, "id" | "createdAt">
  ) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk menambah Uang Masuk.");
      return;
    }
    const newIncome: IncomeItem = {
      ...newIncData,
      createdBy: newIncData.createdBy || currentUser?.name || "Nahel",
      id: "INC-" + new Date().getTime(),
      createdAt: new Date().toISOString(),
    };
    const updated = [newIncome, ...incomes];
    setIncomes(updated);
    localStorage.setItem("local_incomes", JSON.stringify(updated));
    showToast("✓ Pemasukan berhasil disimpan!");

    if (scriptUrl) {
      setIsLoading(true);
      try {
        const res = await postToSheetsProxy({
          action: "add_income",
          data: serializeIncomeForSheet(newIncome),
        });
        const json = await res.json().catch(() => null);
        if (json && json.status === "success") {
          setSyncStatus("synced");
        } else if (json && json.message === "Aksi tidak dikenali") {
          showToast(
            "Tersimpan lokal. Update Apps Script agar Uang Masuk sinkron ke Sheets.",
            "info"
          );
        }
      } catch (err) {
        console.error("Gagal kirim uang masuk ke Google Spreadsheet", err);
        setSyncStatus("error");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleUpdateIncome = async (updatedInc: IncomeItem) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk mengubah Uang Masuk.");
      return;
    }
    const updated = incomes.map((item) =>
      item.id === updatedInc.id ? updatedInc : item
    );
    setIncomes(updated);
    localStorage.setItem("local_incomes", JSON.stringify(updated));
    showToast("✓ Catatan pemasukan berhasil diperbarui!");

    if (scriptUrl) {
      setIsLoading(true);
      try {
        const res = await postToSheetsProxy({
          action: "edit_income",
          data: serializeIncomeForSheet(updatedInc),
        });
        const json = await res.json().catch(() => null);
        if (json && json.status === "success") {
          setSyncStatus("synced");
        }
      } catch (err) {
        console.error("Gagal update uang masuk di Google Spreadsheet", err);
        setSyncStatus("error");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleDeleteIncome = async (id: string) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk menghapus Uang Masuk.");
      return;
    }
    const updated = incomes.filter((item) => item.id !== id);
    setIncomes(updated);
    localStorage.setItem("local_incomes", JSON.stringify(updated));
    showToast("Catatan uang masuk telah dihapus.", "info");

    if (scriptUrl) {
      setIsLoading(true);
      try {
        const res = await postToSheetsProxy({ action: "delete_income", id });
        const json = await res.json().catch(() => null);
        if (json && json.status === "success") {
          setSyncStatus("synced");
        }
      } catch (err) {
        console.error("Gagal hapus uang masuk di Google Spreadsheet", err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleSaveScriptUrl = (url: string) => {
    if (!isAdmin) {
      openLoginModal("Login Admin diperlukan untuk mengubah URL Google Sheets.");
      return;
    }
    setScriptUrl(url);
    localStorage.setItem("gapps_script_url", url);
    if (url) {
      fetchSpreadsheetData(url);
    } else {
      setSyncStatus("local");
    }
  };

  const handleNavigateTransactions = (statusFilter: "ALL" | "Lunas" | "Bon" = "ALL") => {
    setTransactionStatusFilter(statusFilter);
    setTransactionSearchTerm("");
    setTransactionCategoryFilter("ALL");
    setTransactionDateFrom("");
    setTransactionDateTo("");
    setFilterTrigger((n) => n + 1);
    setFinanceSubTab("expenses");
    setActiveSection("transactions");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRecordContractorWeek = (nextWeekNo: number) => {
    openExpenseForm({
      category: CONTRACTOR_CATEGORY,
      itemName: "Upah tenaga kerja pembangunan rumah",
      qty: 3,
      unit: "pekerja",
      unitPrice: 1000000,
      paymentStatus: "Lunas",
      weekNo: nextWeekNo,
      nonce: Date.now(),
    });
  };

  const showExpenseModal = isExpenseFormOpen || editingExpense !== null;

  return (
    <div
      data-theme={theme}
      data-palette={colorPalette}
      className="app-shell min-h-[100dvh] pb-28 lg:pb-10 font-sans antialiased"
    >
      {/* Floating Global Toast Notification */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-lg border max-w-[92vw]"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor:
              toast.type === "error"
                ? "var(--danger)"
                : toast.type === "info"
                ? "var(--border-strong)"
                : "var(--mint)",
            color: "var(--text-primary)",
          }}
        >
          <CheckCircle2
            className="w-4 h-4 shrink-0"
            style={{
              color:
                toast.type === "error"
                  ? "var(--danger-text)"
                  : toast.type === "info"
                  ? "var(--text-secondary)"
                  : "var(--mint-text)",
            }}
          />
          <span className="text-xs sm:text-sm font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Responsive Top Header (Mobile Compact + Desktop Full Navigation) */}
      <header className="sticky top-0 z-30 dash-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="force-white w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--emerald-deep)",
                color: "#FFFFFF",
              }}
            >
              <Home className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <h1
                className="text-[15px] font-bold tracking-[-0.015em] truncate leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                {greeting}
              </h1>
              <p
                className="text-xs font-normal truncate leading-snug mt-0.5"
                style={{ color: "var(--text-secondary)" }}
              >
                Jl. Petani Gg. Ibrahim, Pontianak
              </p>
            </div>
          </div>

          {/* Desktop Navigation Bar */}
          <nav
            aria-label="Navigasi Desktop"
            className="hidden lg:flex items-center gap-1 rounded-full p-1 border"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive ? "var(--nav-active-bg)" : "transparent",
                    color: isActive ? "var(--nav-active-fg)" : "var(--text-secondary)",
                  }}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsQuickActionOpen((prev) => !prev)}
              aria-expanded={isQuickActionOpen}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-xl px-3.5 h-10 text-xs font-semibold cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: "var(--fab-bg)",
                color: "var(--fab-fg)",
              }}
            >
              <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>Catat</span>
            </button>

            <button
              type="button"
              onClick={() => setIsReminderOpen(true)}
              aria-label="Notifikasi & Pengingat"
              title="Notifikasi & Pengingat"
              className="relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors active:opacity-80 cursor-pointer border"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <Bell className="w-[18px] h-[18px]" />
              {(reminderSettings.enabled || isReminderBannerVisible) && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: isReminderBannerVisible
                      ? "var(--amber)"
                      : "var(--emerald-fresh)",
                  }}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => openLoginModal(null)}
              aria-label={isAdmin ? `Login sebagai ${currentUser?.name}` : "Login Admin"}
              title={
                isAdmin
                  ? `Login sebagai ${currentUser?.name} (${currentUser?.email})`
                  : "Login Admin (Edit, Hapus, Uang Masuk & Pengaturan)"
              }
              className="h-10 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold transition-colors active:opacity-80 cursor-pointer border"
              style={{
                backgroundColor: isAdmin ? "var(--tile-mint-bg)" : "var(--bg-surface)",
                borderColor: isAdmin ? "var(--tile-mint-border)" : "var(--border-subtle)",
                color: isAdmin ? "var(--tile-mint-text)" : "var(--text-primary)",
              }}
            >
              {isAdmin ? (
                <>
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">{currentUser?.name}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Login</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                requireAdmin(
                  "Login Admin diperlukan untuk membuka Pengaturan & Google Sheets.",
                  () => setIsSettingsOpen(true)
                )
              }
              aria-label="Pengaturan & Integrasi"
              title="Pengaturan & Integrasi"
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors active:opacity-80 cursor-pointer border"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 lg:pt-6 space-y-4 lg:space-y-6">
        {/* Compact Reminder Banner (only when active & due) */}
        {isReminderBannerVisible && (
          <section
            role="status"
            aria-label="Pengingat Catat Keuangan"
            className="rounded-2xl p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: "var(--orange-soft)",
              borderColor: "transparent",
            }}
          >
            <div className="min-w-0">
              <p
                className="text-xs font-bold"
                style={{ color: "var(--orange-text)" }}
              >
                Pengingat Catat Keuangan ({reminderSettings.time})
              </p>
              <p
                className="text-xs mt-0.5"
                style={{ color: "var(--text-secondary)" }}
              >
                {reminderSettings.note || DEFAULT_REMINDER_SETTINGS.note}
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsReminderBannerVisible(false);
                  openExpenseForm();
                }}
                className="force-white px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--mint)", color: "#ffffff" }}
              >
                Catat
              </button>
              <button
                type="button"
                onClick={handleSnoozeReminder}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-secondary)",
                }}
              >
                <Clock className="w-3 h-3" />
                1 Jam
              </button>
              <button
                type="button"
                onClick={handleDismissReminderToday}
                aria-label="Tutup pengingat hari ini"
                className="p-1.5 rounded-xl cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-muted)",
                }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        )}

        {/* Active Module Content */}
        {activeSection === "dashboard" && (
          <HomeDashboard
            expenses={expenses}
            metrics={projectMetrics}
            onOpenCashAccounts={() => {
              setFinanceSubTab("incomes");
              setActiveSection("transactions");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenTransactions={handleNavigateTransactions}
            onOpenBudgetBreakdown={() => setIsBudgetBreakdownOpen(true)}
            onOpenLaborRecap={() => setIsLaborRecapOpen(true)}
            onOpenProjectRecapPrint={() => setIsProjectRecapPrintOpen(true)}
            onMarkPaid={handleTogglePaymentStatus}
            onAddNewExpense={() => openExpenseForm()}
            onAddNewIncome={() =>
              requireAdmin(
                "Login Admin diperlukan untuk mengakses & mencatat Uang Masuk.",
                () => {
                  setEditingIncome(null);
                  setIsIncomeOpen(true);
                }
              )
            }
            onRecordNextContractorWeek={handleRecordContractorWeek}
          />
        )}

        {activeSection === "transactions" && (
          <FinanceSection
            activeSubTab={financeSubTab}
            onChangeSubTab={setFinanceSubTab}
            expenses={expenses}
            incomes={incomes}
            categories={categories}
            metrics={projectMetrics}
            isLoading={isLoading}
            externalStatusFilter={transactionStatusFilter}
            externalSearchTerm={transactionSearchTerm}
            externalCategoryFilter={transactionCategoryFilter}
            externalDateFrom={transactionDateFrom}
            externalDateTo={transactionDateTo}
            filterTrigger={filterTrigger}
            onAddExpense={() => openExpenseForm()}
            onEditExpense={(item) =>
              requireAdmin(
                "Login Admin diperlukan untuk mengedit transaksi.",
                () => {
                  setPrefillData(null);
                  setEditingExpense(item);
                  setIsExpenseFormOpen(true);
                }
              )
            }
            onDuplicateExpense={handleDuplicateExpense}
            onDeleteExpense={handleDeleteExpense}
            onTogglePaymentStatus={handleTogglePaymentStatus}
            onOpenIncomeModal={(item) =>
              requireAdmin(
                "Login Admin diperlukan untuk mengakses & mencatat Uang Masuk.",
                () => {
                  setEditingIncome(item || null);
                  setIsIncomeOpen(true);
                }
              )
            }
            onDeleteIncome={handleDeleteIncome}
            onOpenReceiptImport={() => {
              setReceiptInitialImage(null);
              setIsReceiptImportOpen(true);
            }}
            onOpenWhatsAppImport={() => setIsWhatsAppImportOpen(true)}
            isAdmin={isAdmin}
            onRequestLogin={(reason) => openLoginModal(reason)}
          />
        )}

        {activeSection === "price-research" && (
          <PriceResearchSection
            expenses={expenses}
            categories={categories}
            onUseForExpense={(prefill) => openExpenseForm(prefill)}
            onOpenCalculator={() => setIsCalcOpen(true)}
            onShowToast={showToast}
          />
        )}

        {activeSection === "account" && (
          <AccountSection
            metrics={projectMetrics}
            syncStatus={syncStatus}
            isLoading={isLoading}
            theme={theme}
            colorPalette={colorPalette}
            categoryCount={categories.length}
            reminderSettings={reminderSettings}
            currentUser={currentUser}
            onOpenLogin={() => openLoginModal(null)}
            onLogout={handleLogout}
            onRefreshSync={() => fetchSpreadsheetData(scriptUrl)}
            onOpenSettings={() =>
              requireAdmin(
                "Login Admin diperlukan untuk membuka Pengaturan & Google Sheets.",
                () => setIsSettingsOpen(true)
              )
            }
            onToggleTheme={toggleTheme}
            onSelectColorPalette={handleSelectColorPalette}
            onOpenCategories={() =>
              requireAdmin(
                "Login Admin diperlukan untuk mengelola Kategori.",
                () => setIsCategoriesOpen(true)
              )
            }
            onOpenReminder={() => setIsReminderOpen(true)}
            onOpenLaborRecap={() => setIsLaborRecapOpen(true)}
            onOpenProjectRecapPrint={() => setIsProjectRecapPrintOpen(true)}
            onOpenBudgetBreakdown={() => setIsBudgetBreakdownOpen(true)}
            onOpenCalculator={() => setIsCalcOpen(true)}
            onOpenReceiptImport={() => {
              setReceiptInitialImage(null);
              setIsReceiptImportOpen(true);
            }}
            onOpenWhatsAppImport={() => setIsWhatsAppImportOpen(true)}
          />
        )}
      </main>

      {/* Single Unified Bottom Navigation Bar */}
      <BottomNav
        activeSection={activeSection}
        onSelectSection={(section) => {
          setActiveSection(section);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenQuickActions={() => setIsQuickActionOpen((prev) => !prev)}
        isQuickActionOpen={isQuickActionOpen}
      />

      {/* Quick Actions Sheet (triggered by floating central + button) */}
      <QuickActionSheet
        isOpen={isQuickActionOpen}
        onClose={() => setIsQuickActionOpen(false)}
        onAddExpense={() => openExpenseForm()}
        onAddIncome={() =>
          requireAdmin(
            "Login Admin diperlukan untuk mencatat Uang Masuk.",
            () => {
              setEditingIncome(null);
              setIsIncomeOpen(true);
            }
          )
        }
      />

      {/* Expense Form Sheet / Modal (reuses existing ExpenseForm component) */}
      {showExpenseModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingExpense ? "Edit Pengeluaran" : "Tambah Pengeluaran"}
          onClick={closeExpenseForm}
        >
          <div
            className="w-full sm:max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl relative"
            style={{
              backgroundColor: "var(--bg-canvas)",
              paddingBottom: "env(safe-area-inset-bottom, 0px)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="sticky top-0 z-10 px-4 py-3 flex items-center justify-between border-b"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <span
                className="text-sm font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                {editingExpense ? "Edit Transaksi" : "Catat Pengeluaran"}
              </span>
              <button
                type="button"
                onClick={closeExpenseForm}
                aria-label="Tutup form pengeluaran"
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 sm:p-4">
              <ExpenseForm
                onAddExpense={handleAddExpense}
                onUpdateExpense={async (updatedExp) => {
                  await handleUpdateExpense(updatedExp);
                  closeExpenseForm();
                }}
                editingExpense={editingExpense}
                onCancelEdit={closeExpenseForm}
                onClearPrefill={() => setPrefillData(null)}
                onOpenCalculator={() => setIsCalcOpen(true)}
                onOpenWhatsAppImport={() => {
                  closeExpenseForm();
                  setIsWhatsAppImportOpen(true);
                }}
                onOpenReceiptImport={(initialImageDataUrl) => {
                  closeExpenseForm();
                  setReceiptInitialImage(initialImageDataUrl || null);
                  setIsReceiptImportOpen(true);
                }}
                prefillData={prefillData}
                isLoading={isLoading}
                categories={categories}
                defaultCreator={currentUser?.name}
              />
            </div>
          </div>
        </div>
      )}

      {/* Existing Modals (100% preserved & functional) */}
      <MaterialCalculatorModal
        isOpen={isCalcOpen}
        onClose={() => setIsCalcOpen(false)}
        onApplyCalculation={(data) => {
          setIsCalcOpen(false);
          openExpenseForm({ ...data, nonce: Date.now() });
        }}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        scriptUrl={scriptUrl}
        onSaveUrl={handleSaveScriptUrl}
        syncStatus={syncStatus}
        isLoading={isLoading}
        onRefreshSync={() => fetchSpreadsheetData(scriptUrl)}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenCategories={() => setIsCategoriesOpen(true)}
        onOpenReminder={() => setIsReminderOpen(true)}
        categoryCount={categories.length}
        reminderEnabled={reminderSettings.enabled}
      />

      <CategoriesModal
        isOpen={isCategoriesOpen}
        categories={categories}
        onEdit={handleEditCategory}
        expensesCountByCategory={expensesCountByCategory}
        onClose={() => setIsCategoriesOpen(false)}
        onAdd={handleAddCategory}
        onRemove={handleRemoveCategory}
      />

      <IncomeModal
        isOpen={isIncomeOpen}
        onClose={() => {
          setIsIncomeOpen(false);
          setEditingIncome(null);
        }}
        incomes={incomes}
        totalExpenses={projectMetrics.actualConstructionCost}
        initialEditingIncome={editingIncome}
        onAddIncome={handleAddIncome}
        onUpdateIncome={handleUpdateIncome}
        onDeleteIncome={handleDeleteIncome}
        isLoading={isLoading}
      />

      <BudgetBreakdownModal
        isOpen={isBudgetBreakdownOpen}
        onClose={() => setIsBudgetBreakdownOpen(false)}
        expenses={expenses}
        budgets={budgets}
        onOpenLaborRecap={() => setIsLaborRecapOpen(true)}
      />

      <ReminderModal
        isOpen={isReminderOpen}
        onClose={() => setIsReminderOpen(false)}
        settings={reminderSettings}
        onSaveSettings={handleSaveReminderSettings}
        todayExpenseCount={todayExpenseCount}
        onShowToast={showToast}
      />

      <WhatsAppImportModal
        isOpen={isWhatsAppImportOpen}
        onClose={() => setIsWhatsAppImportOpen(false)}
        categories={categories}
        onImportExpenses={handleAddExpensesBatch}
        onSendToForm={(draft: WhatsAppDraftTransaction) => {
          setIsWhatsAppImportOpen(false);
          openExpenseForm({
            date: draft.date,
            category: draft.category,
            itemName: draft.itemName,
            qty: draft.qty,
            unit: draft.unit,
            unitPrice: draft.unitPrice,
            vendor: draft.vendor,
            paymentStatus: draft.paymentStatus,
            notes: draft.notes,
            nonce: Date.now(),
          });
        }}
        isLoading={isLoading}
      />

      <ReceiptImportModal
        isOpen={isReceiptImportOpen}
        onClose={() => {
          setIsReceiptImportOpen(false);
          setReceiptInitialImage(null);
        }}
        categories={categories}
        initialImageDataUrl={receiptInitialImage}
        onImportExpenses={handleAddExpensesBatch}
        onSendToForm={(draft: WhatsAppDraftTransaction, receiptUrl?: string) => {
          setIsReceiptImportOpen(false);
          openExpenseForm({
            date: draft.date,
            category: draft.category,
            itemName: draft.itemName,
            qty: draft.qty,
            unit: draft.unit,
            unitPrice: draft.unitPrice,
            vendor: draft.vendor,
            paymentStatus: draft.paymentStatus,
            notes: draft.notes,
            receiptUrl,
            nonce: Date.now(),
          });
        }}
        isLoading={isLoading}
      />

      <LaborWeeklyRecapModal
        isOpen={isLaborRecapOpen}
        onClose={() => setIsLaborRecapOpen(false)}
        expenses={expenses}
        budgets={budgets}
        onAddNewWeek={(nextWeek) => {
          setIsLaborRecapOpen(false);
          handleRecordContractorWeek(nextWeek);
        }}
        onPrintKJ={(item) => {
          setRecapReceiptItem(item);
        }}
      />

      <ProjectRecapPrintModal
        isOpen={isProjectRecapPrintOpen}
        onClose={() => setIsProjectRecapPrintOpen(false)}
        metrics={projectMetrics}
        totalTransactions={expenses.length}
      />

      {recapReceiptItem && (
        <ReceiptModal
          key={recapReceiptItem.id}
          item={recapReceiptItem}
          onClose={() => setRecapReceiptItem(null)}
        />
      )}

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => {
          setIsLoginOpen(false);
          setLoginPromptReason(null);
        }}
        promptReason={loginPromptReason}
        authConfigured={authConfigured}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          showToast(`✓ Login sebagai ${user.name} (${user.email})`);
          if (scriptUrl) {
            fetchSpreadsheetData(scriptUrl);
          }
        }}
      />
    </div>
  );
}
