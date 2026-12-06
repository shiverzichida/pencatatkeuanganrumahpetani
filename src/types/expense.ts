export interface LaborDetails {
  weekNo?: number;
  startDate?: string;
  endDate?: string;
  workerCount?: number;
  ratePerWorker?: number;
}

export interface ExpenseItem {
  id: string;
  date: string;
  category: string;
  itemName: string;
  qty: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  vendor: string;
  paymentStatus?: "Lunas" | "Bon / Tempo";
  account?: string;
  createdBy?: string;
  isInternalTransfer?: boolean;
  notes?: string;
  receiptUrl?: string; // Data URL (Base64) or external link
  laborDetails?: LaborDetails; // Data Detil Upah Mingguan Tukang
  createdAt?: string;
}

export interface IncomeItem {
  id: string;
  date: string;
  account: string;
  category?: string;
  description: string;
  amount: number;
  paymentStatus?: "Diterima" | "Tertunda";
  createdBy?: string;
  isInternalTransfer?: boolean;
  notes?: string;
  createdAt?: string;
}

export interface BudgetCategory {
  category: string;
  budget: number;
  pessimistic: number;
}

export const CATEGORIES = [
  "Jasa Tukang Borongan",
  "Jasa Tukang Lainnya",
  "Material Struktur Bawah & Pondasi",
  "Material Struktur Atas & Dak Beton",
  "Material Pasangan Dinding & Partisi",
  "Material Rangka Atap & Plafond",
  "Lantai Granit, Keramik & Cat",
  "Kusen Pintu/Jendela, Sanitair & MEP",
  "Konsumsi & Makan Tukang",
  "Transportasi & Ongkir",
  "Alat & Peralatan Kerja",
  "Operasional & Tak Terduga",
] as const;

export const INCOME_CATEGORIES = [
  "Dana dari Suami",
  "Dana dari Istri",
  "Tambahan Modal Proyek",
  "Pengembalian Dana / Refund",
  "Sumber Pemasukan Lainnya",
] as const;

export const PAYMENT_ACCOUNTS = [
  "BCA Audi",
  "Transfer Bank",
  "Tunai / Kas",
  "Rekening Suami",
  "Rekening Istri",
] as const;

export const TRANSACTION_CREATORS = [
  "Nahel",
  "Suami",
  "Istri",
] as const;

export const DEFAULT_BUDGETS: BudgetCategory[] = [
  { category: "Jasa Tukang Borongan", budget: 110000000, pessimistic: 110000000 },
  { category: "Jasa Tukang Lainnya", budget: 10000000, pessimistic: 12000000 },
  { category: "Material Struktur Bawah & Pondasi", budget: 47500000, pessimistic: 52250000 },
  { category: "Material Struktur Atas & Dak Beton", budget: 62500000, pessimistic: 68750000 },
  { category: "Material Pasangan Dinding & Partisi", budget: 42500000, pessimistic: 46750000 },
  { category: "Material Rangka Atap & Plafond", budget: 32500000, pessimistic: 35750000 },
  { category: "Lantai Granit, Keramik & Cat", budget: 37500000, pessimistic: 41250000 },
  { category: "Kusen Pintu/Jendela, Sanitair & MEP", budget: 27500000, pessimistic: 30250000 },
  { category: "Operasional & Tak Terduga", budget: 15000000, pessimistic: 16500000 },
];

export const INITIAL_EXPENSES: ExpenseItem[] = [];
