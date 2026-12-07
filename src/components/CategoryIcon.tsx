"use client";

import React from "react";
import {
  BrickWall,
  Building2,
  Coins,
  DoorOpen,
  Droplets,
  Hammer,
  HardHat,
  HeartHandshake,
  House,
  LucideIcon,
  Package,
  PaintRoller,
  PiggyBank,
  RotateCcw,
  ShieldAlert,
  Shovel,
  Tag,
  Trees,
  Truck,
  UtensilsCrossed,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import { BentoTone, getBentoColors } from "@/lib/categoryColors";

export interface CategoryVisual {
  icon: LucideIcon;
  tone: BentoTone;
  accent: string;
  bg: string;
  border: string;
  text: string;
  sub: string;
}

interface RuleDef {
  match: (key: string) => boolean;
  icon: LucideIcon;
  tone: BentoTone;
  accent: string;
}

const CATEGORY_RULES: RuleDef[] = [
  // Specific non-labor rules that may contain "tukang" (e.g., "Konsumsi & Makan Tukang")
  {
    match: (k) => k.includes("konsumsi") || k.includes("makan") || k.includes("minum") || k.includes("kopi") || k.includes("snack"),
    icon: UtensilsCrossed,
    tone: "rose",
    accent: "#DB2777",
  },
  // Expense categories — exact & keyword matches
  {
    match: (k) => k.includes("borongan"),
    icon: HardHat,
    tone: "gold",
    accent: "#F59E0B",
  },
  {
    match: (k) => k.includes("tukang") || k.includes("upah") || k.includes("pekerja") || k.includes("kuli"),
    icon: Hammer,
    tone: "peach",
    accent: "#EA580C",
  },
  {
    match: (k) => k.includes("struktur bawah") || k.includes("pondasi") || k.includes("galian") || k.includes("tanah"),
    icon: Shovel,
    tone: "sky",
    accent: "#2563EB",
  },
  {
    match: (k) => k.includes("struktur atas") || k.includes("dak") || k.includes("beton") || k.includes("cor") || k.includes("kolom"),
    icon: Building2,
    tone: "lavender",
    accent: "#4F46E5",
  },
  {
    match: (k) => k.includes("dinding") || k.includes("partisi") || k.includes("bata") || k.includes("batako") || k.includes("hebel"),
    icon: BrickWall,
    tone: "peach",
    accent: "#DC2626",
  },
  {
    match: (k) => k.includes("atap") || k.includes("plafond") || k.includes("plafon") || k.includes("rangka") || k.includes("genteng"),
    icon: House,
    tone: "rose",
    accent: "#E11D48",
  },
  {
    match: (k) => k.includes("granit") || k.includes("keramik") || k.includes("cat") || k.includes("lantai") || k.includes("finishing"),
    icon: PaintRoller,
    tone: "lavender",
    accent: "#7C3AED",
  },
  {
    match: (k) => k.includes("kusen") || k.includes("pintu") || k.includes("jendela") || k.includes("sanitair") || k.includes("mep"),
    icon: DoorOpen,
    tone: "teal",
    accent: "#0D9488",
  },
  {
    match: (k) => k.includes("transport") || k.includes("ongkir") || k.includes("bensin") || k.includes("angkut") || k.includes("antar"),
    icon: Truck,
    tone: "sky",
    accent: "#0284C7",
  },
  {
    match: (k) => k.includes("alat") || k.includes("peralatan") || k.includes("mesin") || k.includes("perkakas"),
    icon: Wrench,
    tone: "mint",
    accent: "#16A34A",
  },
  {
    match: (k) => k.includes("operasional") || k.includes("tak terduga") || k.includes("darurat") || k.includes("lain-lain"),
    icon: ShieldAlert,
    tone: "gold",
    accent: "#D97706",
  },

  // Income categories
  {
    match: (k) => k.includes("suami"),
    icon: Wallet,
    tone: "sky",
    accent: "#0284C7",
  },
  {
    match: (k) => k.includes("istri"),
    icon: HeartHandshake,
    tone: "rose",
    accent: "#E11D48",
  },
  {
    match: (k) => k.includes("modal"),
    icon: PiggyBank,
    tone: "lavender",
    accent: "#7C3AED",
  },
  {
    match: (k) => k.includes("refund") || k.includes("pengembalian") || k.includes("kembali"),
    icon: RotateCcw,
    tone: "teal",
    accent: "#0D9488",
  },
  {
    match: (k) => k.includes("pemasukan"),
    icon: Coins,
    tone: "mint",
    accent: "#237227",
  },

  // Helpful fallbacks for custom construction categories
  {
    match: (k) => k.includes("listrik") || k.includes("kabel") || k.includes("lampu"),
    icon: Zap,
    tone: "gold",
    accent: "#EAB308",
  },
  {
    match: (k) => k.includes("air") || k.includes("pipa") || k.includes("pompa") || k.includes("sumur"),
    icon: Droplets,
    tone: "sky",
    accent: "#0EA5E9",
  },
  {
    match: (k) => k.includes("kayu") || k.includes("papan") || k.includes("triplek"),
    icon: Trees,
    tone: "peach",
    accent: "#C2410C",
  },
  {
    match: (k) => k.includes("material") || k.includes("semen") || k.includes("besi") || k.includes("pasir") || k.includes("batu"),
    icon: Package,
    tone: "mint",
    accent: "#237227",
  },
];

const FALLBACK_PALETTE: { tone: BentoTone; accent: string }[] = [
  { tone: "mint", accent: "#237227" },
  { tone: "sky", accent: "#0284C7" },
  { tone: "gold", accent: "#F59E0B" },
  { tone: "lavender", accent: "#7C3AED" },
  { tone: "rose", accent: "#E11D48" },
  { tone: "teal", accent: "#0D9488" },
  { tone: "peach", accent: "#EA580C" },
];

export function getCategoryVisual(category?: string): CategoryVisual {
  const key = (category || "").trim().toLowerCase();

  for (const rule of CATEGORY_RULES) {
    if (key && rule.match(key)) {
      const vars = getBentoColors(rule.tone);
      return {
        icon: rule.icon,
        tone: rule.tone,
        accent: rule.accent,
        bg: vars.bg,
        border: vars.border,
        text: vars.text,
        sub: vars.sub,
      };
    }
  }

  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const pick = FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length];
  const vars = getBentoColors(pick.tone);
  return {
    icon: Tag,
    tone: pick.tone,
    accent: pick.accent,
    bg: vars.bg,
    border: vars.border,
    text: vars.text,
    sub: vars.sub,
  };
}

interface CategoryIconBoxProps {
  category?: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}

export const CategoryIconBox: React.FC<CategoryIconBoxProps> = ({
  category,
  size = "sm",
  className = "",
}) => {
  const visual = getCategoryVisual(category);
  const Icon = visual.icon;

  const boxClasses =
    size === "xs"
      ? "w-6 h-6 rounded-lg"
      : size === "md"
      ? "w-9 h-9 rounded-xl"
      : "w-7 h-7 rounded-xl";

  const iconClasses =
    size === "xs"
      ? "w-3.5 h-3.5"
      : size === "md"
      ? "w-4 h-4"
      : "w-3.5 h-3.5";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 border ${boxClasses} ${className}`}
      style={{
        backgroundColor: visual.bg,
        borderColor: visual.border,
        color: visual.accent,
      }}
    >
      <Icon className={iconClasses} strokeWidth={2.2} />
    </span>
  );
};

interface CategoryPillProps {
  category?: string;
  label?: string;
  className?: string;
}

export const CategoryPill: React.FC<CategoryPillProps> = ({
  category,
  label,
  className = "",
}) => {
  const display = label || category || "Tanpa Kategori";
  const visual = getCategoryVisual(category || display);
  const Icon = visual.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border max-w-full leading-none ${className}`}
      style={{
        backgroundColor: visual.bg,
        borderColor: visual.border,
        color: visual.text,
      }}
    >
      <Icon
        className="w-3 h-3 shrink-0"
        style={{ color: visual.accent }}
        strokeWidth={2.3}
      />
      <span className="truncate">{display}</span>
    </span>
  );
};
