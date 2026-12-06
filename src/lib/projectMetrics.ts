import { BudgetCategory, ExpenseItem, IncomeItem } from "@/types/expense";
import { getDateKey } from "@/lib/utils";
import {
  isInternalTransferExpense,
  isInternalTransferIncome,
} from "@/lib/transactionMeta";

export const CONTRACTOR_CATEGORY = "Jasa Tukang Borongan";
export const OTHER_LABOR_CATEGORY = "Jasa Tukang Lainnya";

export interface CategoryBudgetMetric {
  category: string;
  approvedBudget: number;
  pessimisticBudget: number;
  actualCost: number;
  remaining: number;
  utilizationPercent: number;
  transactionCount: number;
  isOverBudget: boolean;
  isNearLimit: boolean;
}

export interface ContractorInstallmentMetric {
  contractValue: number;
  paidAmount: number;
  remainingAmount: number;
  utilizationPercent: number;
  weeksRecorded: number;
  nextWeekNo: number;
  averageWeeklyAmount: number;
  latestPaymentDate: string | null;
  unpaidLaborItems: ExpenseItem[];
  otherLaborBudget: number;
  otherLaborSpent: number;
  otherLaborRemaining: number;
}

export interface ProjectFinancialMetrics {
  actualConstructionCost: number;
  approvedBudget: number;
  pessimisticBudget: number;
  remainingBudget: number;
  utilizationPercent: number;
  totalIncome: number;
  availableCashBalance: number;
  outstandingUnpaidTotal: number;
  unpaidItems: ExpenseItem[];
  recentTransactions: ExpenseItem[];
  categoryMetrics: CategoryBudgetMetric[];
  contractorMetric: ContractorInstallmentMetric;
}

export function sortExpensesNewestFirst(expenses: ExpenseItem[]): ExpenseItem[] {
  return [...expenses].sort((a, b) => {
    const keyA = getDateKey(a.date);
    const keyB = getDateKey(b.date);
    if (keyA === "unknown" && keyB !== "unknown") return 1;
    if (keyB === "unknown" && keyA !== "unknown") return -1;
    if (keyA !== keyB) return keyB.localeCompare(keyA);
    return (b.id || "").localeCompare(a.id || "");
  });
}

export function computeProjectMetrics(
  expenses: ExpenseItem[],
  budgets: BudgetCategory[],
  incomes: IncomeItem[]
): ProjectFinancialMetrics {
  // Exclude internal account transfers from income & construction cost calculations
  const recognizedExpenses = expenses.filter((item) => !isInternalTransferExpense(item));
  const recognizedIncomes = incomes.filter((item) => !isInternalTransferIncome(item));

  const actualConstructionCost = recognizedExpenses.reduce(
    (sum, item) => sum + (Number(item.totalPrice) || 0),
    0
  );
  const approvedBudget = budgets.reduce((sum, b) => sum + (Number(b.budget) || 0), 0);
  const pessimisticBudget = budgets.reduce((sum, b) => sum + (Number(b.pessimistic) || 0), 0);
  const remainingBudget = approvedBudget - actualConstructionCost;
  const utilizationPercent =
    approvedBudget > 0 ? Math.round((actualConstructionCost / approvedBudget) * 1000) / 10 : 0;

  const totalIncome = recognizedIncomes.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );
  const availableCashBalance = totalIncome - actualConstructionCost;

  const sortedExpenses = sortExpensesNewestFirst(recognizedExpenses);
  const unpaidItems = sortedExpenses.filter((item) => item.paymentStatus === "Bon / Tempo");
  const outstandingUnpaidTotal = unpaidItems.reduce(
    (sum, item) => sum + (Number(item.totalPrice) || 0),
    0
  );

  const recentTransactions = sortedExpenses.slice(0, 5);

  // Build category metrics dynamically from budgets + any expense category not yet in budgets
  const spentByCategory = new Map<string, { amount: number; count: number }>();
  for (const item of recognizedExpenses) {
    const cat = (item.category || "Tanpa Kategori").trim() || "Tanpa Kategori";
    const prev = spentByCategory.get(cat) || { amount: 0, count: 0 };
    prev.amount += Number(item.totalPrice) || 0;
    prev.count += 1;
    spentByCategory.set(cat, prev);
  }

  const seenCategories = new Set<string>();
  const categoryMetrics: CategoryBudgetMetric[] = budgets.map((b) => {
    seenCategories.add(b.category);
    const stats = spentByCategory.get(b.category) || { amount: 0, count: 0 };
    const approved = Number(b.budget) || 0;
    const pessimistic = Number(b.pessimistic) || 0;
    const actual = stats.amount;
    const remaining = approved - actual;
    const pct = approved > 0 ? Math.round((actual / approved) * 100) : actual > 0 ? 100 : 0;
    return {
      category: b.category,
      approvedBudget: approved,
      pessimisticBudget: pessimistic,
      actualCost: actual,
      remaining,
      utilizationPercent: pct,
      transactionCount: stats.count,
      isOverBudget: approved > 0 && actual > approved,
      isNearLimit: approved > 0 && pct >= 85 && actual <= approved,
    };
  });

  // Include any unbudgeted categories that have actual spending
  for (const [cat, stats] of spentByCategory.entries()) {
    if (!seenCategories.has(cat)) {
      categoryMetrics.push({
        category: cat,
        approvedBudget: 0,
        pessimisticBudget: 0,
        actualCost: stats.amount,
        remaining: -stats.amount,
        utilizationPercent: 100,
        transactionCount: stats.count,
        isOverBudget: stats.amount > 0,
        isNearLimit: false,
      });
    }
  }

  // Contractor & worker dynamic metrics
  const contractorBudgetRow = budgets.find((b) => b.category === CONTRACTOR_CATEGORY);
  const contractValue = Number(contractorBudgetRow?.budget) || 0;
  const contractorItems = sortedExpenses.filter((e) => e.category === CONTRACTOR_CATEGORY);
  const paidAmount = contractorItems.reduce(
    (sum, item) => sum + (Number(item.totalPrice) || 0),
    0
  );
  const remainingAmount = Math.max(contractValue - paidAmount, 0);
  const contractorUtilization =
    contractValue > 0 ? Math.round((paidAmount / contractValue) * 100) : 0;

  let maxWeekNo = 0;
  contractorItems.forEach((item, idx) => {
    let week = item.laborDetails?.weekNo;
    if (!week) {
      const text = `${item.notes || ""} ${item.itemName || ""}`;
      const m = text.match(/pekan\s*(?:ke-|#|\s)(\d+)/i);
      if (m) week = parseInt(m[1], 10);
    }
    if (week && week > maxWeekNo) maxWeekNo = week;
    else if (!week && idx + 1 > maxWeekNo) maxWeekNo = idx + 1;
  });

  const weeksRecorded = contractorItems.length;
  const nextWeekNo = Math.max(maxWeekNo, weeksRecorded) + 1;
  const averageWeeklyAmount =
    weeksRecorded > 0 ? Math.round(paidAmount / weeksRecorded) : 0;
  const latestPaymentDate = contractorItems[0]?.date || null;

  const unpaidLaborItems = unpaidItems.filter(
    (e) => e.category === CONTRACTOR_CATEGORY || e.category === OTHER_LABOR_CATEGORY
  );

  const otherLaborBudgetRow = budgets.find((b) => b.category === OTHER_LABOR_CATEGORY);
  const otherLaborBudget = Number(otherLaborBudgetRow?.budget) || 0;
  const otherLaborSpent = recognizedExpenses
    .filter((e) => e.category === OTHER_LABOR_CATEGORY)
    .reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0);

  return {
    actualConstructionCost,
    approvedBudget,
    pessimisticBudget,
    remainingBudget,
    utilizationPercent,
    totalIncome,
    availableCashBalance,
    outstandingUnpaidTotal,
    unpaidItems,
    recentTransactions,
    categoryMetrics,
    contractorMetric: {
      contractValue,
      paidAmount,
      remainingAmount,
      utilizationPercent: contractorUtilization,
      weeksRecorded,
      nextWeekNo,
      averageWeeklyAmount,
      latestPaymentDate,
      unpaidLaborItems,
      otherLaborBudget,
      otherLaborSpent,
      otherLaborRemaining: Math.max(otherLaborBudget - otherLaborSpent, 0),
    },
  };
}
