export type BentoTone =
  | "mint"
  | "gold"
  | "sky"
  | "rose"
  | "lavender"
  | "peach"
  | "teal";

export interface BentoColorVars {
  tone: BentoTone;
  bg: string;
  border: string;
  text: string;
  sub: string;
  dot: string;
}

const TONE_MAP: Record<BentoTone, BentoColorVars> = {
  mint: {
    tone: "mint",
    bg: "var(--tile-mint-bg)",
    border: "var(--tile-mint-border)",
    text: "var(--tile-mint-text)",
    sub: "var(--tile-mint-sub)",
    dot: "#237227",
  },
  gold: {
    tone: "gold",
    bg: "var(--tile-gold-bg)",
    border: "var(--tile-gold-border)",
    text: "var(--tile-gold-text)",
    sub: "var(--tile-gold-sub)",
    dot: "#FFAA00",
  },
  sky: {
    tone: "sky",
    bg: "var(--tile-sky-bg)",
    border: "var(--tile-sky-border)",
    text: "var(--tile-sky-text)",
    sub: "var(--tile-sky-sub)",
    dot: "#0284C7",
  },
  rose: {
    tone: "rose",
    bg: "var(--tile-rose-bg)",
    border: "var(--tile-rose-border)",
    text: "var(--tile-rose-text)",
    sub: "var(--tile-rose-sub)",
    dot: "#E11D48",
  },
  lavender: {
    tone: "lavender",
    bg: "var(--tile-lavender-bg)",
    border: "var(--tile-lavender-border)",
    text: "var(--tile-lavender-text)",
    sub: "var(--tile-lavender-sub)",
    dot: "#7C3AED",
  },
  peach: {
    tone: "peach",
    bg: "var(--tile-peach-bg)",
    border: "var(--tile-peach-border)",
    text: "var(--tile-peach-text)",
    sub: "var(--tile-peach-sub)",
    dot: "#EA580C",
  },
  teal: {
    tone: "teal",
    bg: "var(--tile-teal-bg)",
    border: "var(--tile-teal-border)",
    text: "var(--tile-teal-text)",
    sub: "var(--tile-teal-sub)",
    dot: "#0D9488",
  },
};

const TONE_ORDER: BentoTone[] = [
  "mint",
  "gold",
  "sky",
  "rose",
  "lavender",
  "peach",
  "teal",
];

export function getBentoColors(tone: BentoTone): BentoColorVars {
  return TONE_MAP[tone];
}

export function getCategoryColorVars(category?: string): BentoColorVars {
  const key = (category || "").trim().toLowerCase();
  if (!key) return TONE_MAP.mint;
  if (key.includes("tukang") || key.includes("upah") || key.includes("borongan")) {
    return TONE_MAP.gold;
  }
  if (key.includes("pondasi") || key.includes("struktur")) {
    return TONE_MAP.sky;
  }
  if (key.includes("dinding") || key.includes("partisi") || key.includes("bata")) {
    return TONE_MAP.peach;
  }
  if (key.includes("atap") || key.includes("plafon") || key.includes("rangka")) {
    return TONE_MAP.rose;
  }
  if (key.includes("listrik") || key.includes("air") || key.includes("plumbing") || key.includes("sanitasi")) {
    return TONE_MAP.teal;
  }
  if (key.includes("finishing") || key.includes("cat") || key.includes("keramik") || key.includes("pintu")) {
    return TONE_MAP.lavender;
  }
  if (key.includes("material") || key.includes("semen") || key.includes("besi")) {
    return TONE_MAP.mint;
  }
  if (key.includes("suami")) return TONE_MAP.sky;
  if (key.includes("istri")) return TONE_MAP.rose;
  if (key.includes("modal")) return TONE_MAP.lavender;
  if (key.includes("refund") || key.includes("kembali")) return TONE_MAP.teal;

  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return TONE_MAP[TONE_ORDER[hash % TONE_ORDER.length]];
}

export type AppColorPalette = "forest" | "violet" | "sunshine" | "blossom";

export interface PalettePresetInfo {
  id: AppColorPalette;
  name: string;
  desc: string;
  swatches: [string, string, string, string];
}

export const PALETTE_PRESETS: PalettePresetInfo[] = [
  {
    id: "forest",
    name: "Hutan & Emas",
    desc: "Hijau rimbun, emas marigold, kartu warna-warni",
    swatches: ["#237227", "#519A66", "#FFAA00", "#FFD786"],
  },
  {
    id: "violet",
    name: "Ungu Ceria",
    desc: "Ungu modern cerah dengan kartu pastel warna-warni",
    swatches: ["#6C5CE7", "#8B7DF2", "#FF8A65", "#FFE082"],
  },
  {
    id: "sunshine",
    name: "Kuning Hangat",
    desc: "Kuning madu hangat & hijau toska segar",
    swatches: ["#EBB035", "#1F6361", "#F2A2B1", "#CBE5D4"],
  },
  {
    id: "blossom",
    name: "Pink Pastel",
    desc: "Pink pastel ceria, kuning cerah, dan kartu warna",
    swatches: ["#F2B5D9", "#F2D23C", "#A8DFF2", "#B8E69A"],
  },
];
