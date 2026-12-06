import { ExpenseItem } from "@/types/expense";
import { angkaTerbilang, formatDateDMonthY, formatDateIndo, formatRupiah } from "./utils";

export interface LaborRecapPngRow {
  weekNo: number;
  startDate: string;
  endDate: string;
  workerCount: number;
  ratePerWorker: number;
  totalWage: number;
  cumulativePayment: number;
  paymentDate: string;
}

export interface LaborRecapPngPayload {
  rows: LaborRecapPngRow[];
  contractValue: number;
  totalWagePaid: number;
  remainingContract: number;
  maxAllowable80: number;
  remainingAllowable: number;
  retention20: number;
  percentOfContract: string;
}

export interface ReceiptPngPayload {
  item: ExpenseItem;
  receiptType: "KJ" | "KW";
  receiptNo: string;
  payerName: string;
  receiverName: string;
  paymentMethod: "Tunai" | "Transfer Bank";
  periodText: string;
  laborBreakdownText: string;
  terbilangText: string;
}

export interface ProjectRecapCategoryRow {
  category: string;
  transactionCount: number;
  approvedBudget: number;
  actualCost: number;
  remaining: number;
  utilizationPercent: number;
}

export interface ProjectFinancialRecapPngPayload {
  actualConstructionCost: number;
  approvedBudget: number;
  pessimisticBudget: number;
  remainingBudget: number;
  utilizationPercent: number;
  totalIncome: number;
  availableCashBalance: number;
  outstandingUnpaidTotal: number;
  unpaidCount: number;
  totalTransactions: number;
  categories: ProjectRecapCategoryRow[];
}

function stripRupiahPrefix(value: number): string {
  return formatRupiah(value).replace(/^Rp\s*/i, "");
}

export function buildLaborReceiptPngPayload(
  item: ExpenseItem,
  row: Pick<
    LaborRecapPngRow,
    "weekNo" | "startDate" | "endDate" | "workerCount" | "ratePerWorker" | "totalWage"
  >
): ReceiptPngPayload {
  const receiptNo = `KJ-${String(row.weekNo).padStart(3, "0")}`;
  const rangeText =
    row.startDate && row.endDate
      ? `${formatDateDMonthY(row.startDate)} sd. ${formatDateDMonthY(row.endDate)}`
      : row.startDate
      ? formatDateDMonthY(row.startDate)
      : "";
  const totalWage = Number(item.totalPrice) || row.totalWage || row.workerCount * row.ratePerWorker;

  return {
    item: {
      ...item,
      totalPrice: totalWage,
      laborDetails: {
        ...item.laborDetails,
        weekNo: row.weekNo,
        startDate: row.startDate,
        endDate: row.endDate,
        workerCount: row.workerCount,
        ratePerWorker: row.ratePerWorker,
      },
    },
    receiptType: "KJ",
    receiptNo,
    payerName: "Nahel Al Fath Ichida (Pihak Pertama)",
    receiverName: item.vendor
      ? `${item.vendor} (Pihak Kedua)`
      : "Mandor / Kepala Tukang (Pihak Kedua)",
    paymentMethod: "Tunai",
    periodText: `Pekan ke-${row.weekNo}${rangeText ? ` (${rangeText})` : ""}`,
    laborBreakdownText: `${row.workerCount} pekerja x ${formatRupiah(row.ratePerWorker)} = ${formatRupiah(totalWage)}`,
    terbilangText: angkaTerbilang(totalWage),
  };
}

export function sanitizePngFilename(baseName: string): string {
  const cleaned = (baseName || "dokumen")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return `${cleaned || "dokumen"}.png`;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const content = (text || "").trim();
  if (!content) return [""];
  const words = content.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        // Pecah kata yang sangat panjang agar tidak keluar kotak
        let chunk = "";
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function triggerPngLinkDownload(href: string, filename: string, revokeAfter?: boolean) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (revokeAfter) {
    setTimeout(() => URL.revokeObjectURL(href), 15000);
  }
}

function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const fallbackDataUrl = () => {
      try {
        const dataUrl = canvas.toDataURL("image/png");
        if (!dataUrl || !dataUrl.startsWith("data:image/png")) {
          reject(new Error("Gagal membuat file PNG dari kanvas."));
          return;
        }
        triggerPngLinkDownload(dataUrl, filename, false);
        resolve();
      } catch (err) {
        reject(err instanceof Error ? err : new Error("Gagal mengunduh file PNG."));
      }
    };

    if (typeof canvas.toBlob !== "function") {
      fallbackDataUrl();
      return;
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          fallbackDataUrl();
          return;
        }
        const url = URL.createObjectURL(blob);
        triggerPngLinkDownload(url, filename, true);
        resolve();
      },
      "image/png",
      1
    );
  });
}

/**
 * Merender lembar Rekapitulasi Pembayaran Mingguan Jasa Bangun ke elemen Canvas (2x).
 */
function buildLaborRecapCanvas(payload: LaborRecapPngPayload): HTMLCanvasElement {
  const scale = 2;
  const width = 1080;
  const padX = 44;
  const contentW = width - padX * 2;
  const rowH = 38;
  const headerH = 54;
  const tableRowsCount = Math.max(1, payload.rows.length);
  const tableH = headerH + tableRowsCount * rowH;

  // Ukur teks catatan agar terbungkus rapi dan tidak terpotong
  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");
  if (!mCtx) throw new Error("Canvas 2D tidak didukung di browser ini.");

  const noteBullets = [
    "• Pembayaran upah tenaga kerja dilakukan secara mingguan setiap hari Sabtu berdasarkan opname progres.",
    `• Akumulasi nilai maksimal yang dapat dibayarkan selama proyek berjalan adalah 80% dari nilai kontrak (${formatRupiah(payload.maxAllowable80)}).`,
    `• Sisa 20% (${formatRupiah(payload.retention20)}) ditahan sebagai retensi dan dilunasi setelah serah terima pekerjaan selesai 100%.`,
  ];
  mCtx.font = "500 12px Arial, Helvetica, sans-serif";
  const wrappedNotes: string[] = [];
  for (const bullet of noteBullets) {
    const lines = wrapCanvasText(mCtx, bullet, contentW - 36);
    lines.forEach((line, idx) => {
      wrappedNotes.push(idx === 0 ? line : `  ${line}`);
    });
  }

  // Hitung tinggi total dokumen secara akurat
  const topHeaderH = 112;
  const summaryH = 196;
  const notesH = 42 + wrappedNotes.length * 20 + 14;
  const signaturesH = 148;
  const totalHeight = 40 + topHeaderH + 12 + tableH + 24 + summaryH + 18 + notesH + 28 + signaturesH + 32;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak didukung di browser ini.");

  ctx.scale(scale, scale);

  // Latar kertas putih bersih
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, totalHeight);

  let y = 40;

  // Kop / Judul Dokumen
  ctx.textAlign = "center";
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 22px Arial, Helvetica, sans-serif";
  ctx.fillText("REKAPITULASI PEMBAYARAN MINGGUAN", width / 2, y + 22);

  ctx.fillStyle = "#1e293b";
  ctx.font = "800 18px Arial, Helvetica, sans-serif";
  ctx.fillText("JASA BANGUN", width / 2, y + 48);

  ctx.fillStyle = "#475569";
  ctx.font = "500 13px Arial, Helvetica, sans-serif";
  ctx.fillText(
    "Proyek Pembangunan Rumah Tinggal Nahel Al Fath • Jl. Petani Gg. Ibrahim, Kota Pontianak",
    width / 2,
    y + 72
  );

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(padX, y + 92);
  ctx.lineTo(width - padX, y + 92);
  ctx.stroke();

  y += topHeaderH + 12;

  // Tabel Rekapitulasi (8 kolom)
  const columns: { label: string; sub?: string; ratio: number; align: "center" | "right"; highlight?: boolean }[] = [
    { label: "PERIODE", ratio: 0.1, align: "center" },
    { label: "TGL MULAI", ratio: 0.13, align: "center" },
    { label: "TGL AKHIR", ratio: 0.13, align: "center" },
    { label: "PEKERJA", sub: "(orang)", ratio: 0.09, align: "center" },
    { label: "UPAH / PEKERJA", sub: "(Rp)", ratio: 0.14, align: "right" },
    { label: "TOTAL UPAH", sub: "(Rp)", ratio: 0.14, align: "right" },
    { label: "AKUMULASI", sub: "(Rp)", ratio: 0.14, align: "right", highlight: true },
    { label: "TGL BAYAR", ratio: 0.13, align: "center" },
  ];

  // Header Tabel
  let colX = padX;
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(padX, y, contentW, headerH);

  for (const col of columns) {
    const colW = contentW * col.ratio;
    if (col.highlight) {
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(colX, y, colW, headerH);
    }
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.strokeRect(colX, y, colW, headerH);

    ctx.fillStyle = col.highlight ? "#92400e" : "#0f172a";
    ctx.textAlign = "center";
    ctx.font = "700 11px Arial, Helvetica, sans-serif";
    if (col.sub) {
      ctx.fillText(col.label, colX + colW / 2, y + 22);
      ctx.fillStyle = col.highlight ? "#b45309" : "#475569";
      ctx.font = "400 10px Arial, Helvetica, sans-serif";
      ctx.fillText(col.sub, colX + colW / 2, y + 39);
    } else {
      ctx.fillText(col.label, colX + colW / 2, y + 31);
    }
    colX += colW;
  }

  y += headerH;

  // Baris Data
  if (payload.rows.length === 0) {
    ctx.strokeStyle = "#cbd5e1";
    ctx.strokeRect(padX, y, contentW, rowH);
    ctx.fillStyle = "#64748b";
    ctx.textAlign = "center";
    ctx.font = "500 13px Arial, Helvetica, sans-serif";
    ctx.fillText("Belum ada transaksi pembayaran upah tukang yang tercatat.", width / 2, y + 24);
    y += rowH;
  } else {
    for (let idx = 0; idx < payload.rows.length; idx++) {
      const r = payload.rows[idx];
      const values = [
        `Pekan #${r.weekNo}`,
        formatDateDMonthY(r.startDate),
        formatDateDMonthY(r.endDate),
        String(r.workerCount),
        stripRupiahPrefix(r.ratePerWorker),
        stripRupiahPrefix(r.totalWage),
        stripRupiahPrefix(r.cumulativePayment),
        formatDateDMonthY(r.paymentDate),
      ];

      colX = padX;
      for (let c = 0; c < columns.length; c++) {
        const col = columns[c];
        const colW = contentW * col.ratio;
        if (col.highlight) {
          ctx.fillStyle = "#fffbeb";
          ctx.fillRect(colX, y, colW, rowH);
        } else if (idx % 2 === 1) {
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(colX, y, colW, rowH);
        }

        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.strokeRect(colX, y, colW, rowH);

        if (c === 0) {
          ctx.fillStyle = "#b45309";
          ctx.font = "700 12.5px Arial, Helvetica, sans-serif";
        } else if (c === 6) {
          ctx.fillStyle = "#92400e";
          ctx.font = "900 13px Consolas, monospace";
        } else if (c === 4 || c === 5) {
          ctx.fillStyle = "#0f172a";
          ctx.font = c === 5 ? "700 12.5px Consolas, monospace" : "500 12.5px Consolas, monospace";
        } else {
          ctx.fillStyle = "#0f172a";
          ctx.font = c === 3 || c === 7 ? "700 12.5px Arial, Helvetica, sans-serif" : "500 12.5px Arial, Helvetica, sans-serif";
        }

        if (col.align === "right") {
          ctx.textAlign = "right";
          ctx.fillText(values[c], colX + colW - 10, y + 24);
        } else {
          ctx.textAlign = "center";
          ctx.fillText(values[c], colX + colW / 2, y + 24);
        }
        colX += colW;
      }
      y += rowH;
    }
  }

  y += 24;

  // Kartu Ringkasan Kontrak
  drawRoundedRect(ctx, padX, y, contentW, summaryH, 10);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 13px Arial, Helvetica, sans-serif";
  ctx.fillText("KETERANGAN & POSISI NILAI KONTRAK BORONGAN:", padX + 18, y + 28);

  const summaryItems: { label: string; value: string; color: string }[] = [
    {
      label: "Total Nilai Kontrak Borongan:",
      value: formatRupiah(payload.contractValue),
      color: "#0f172a",
    },
    {
      label: "Akumulasi Pembayaran (s.d saat ini):",
      value: `${formatRupiah(payload.totalWagePaid)} (${payload.percentOfContract}%)`,
      color: "#047857",
    },
    {
      label: "Sisa Nilai Kontrak:",
      value: formatRupiah(payload.remainingContract),
      color: "#b45309",
    },
    {
      label: "Plafon Maksimal Berjalan (80% Kontrak):",
      value: `${formatRupiah(payload.maxAllowable80)} (Sisa: ${formatRupiah(payload.remainingAllowable)})`,
      color: "#0f172a",
    },
    {
      label: "Retensi Pelunasan Akhir (20% Kontrak - Selesai Fisik):",
      value: formatRupiah(payload.retention20),
      color: "#334155",
    },
  ];

  let sy = y + 54;
  for (let i = 0; i < summaryItems.length; i++) {
    const s = summaryItems[i];
    ctx.textAlign = "left";
    ctx.fillStyle = "#334155";
    ctx.font = "600 13px Arial, Helvetica, sans-serif";
    ctx.fillText(s.label, padX + 18, sy);

    ctx.textAlign = "right";
    ctx.fillStyle = s.color;
    ctx.font = "700 13.5px Consolas, monospace";
    ctx.fillText(s.value, width - padX - 18, sy);

    if (i < summaryItems.length - 1) {
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX + 18, sy + 10);
      ctx.lineTo(width - padX - 18, sy + 10);
      ctx.stroke();
    }
    sy += 30;
  }

  y += summaryH + 18;

  // Kotak Ketentuan
  drawRoundedRect(ctx, padX, y, contentW, notesH, 10);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 12.5px Arial, Helvetica, sans-serif";
  ctx.fillText("CATATAN & KETENTUAN PEMBAYARAN:", padX + 18, y + 26);

  ctx.fillStyle = "#334155";
  ctx.font = "500 12px Arial, Helvetica, sans-serif";
  let ny = y + 48;
  for (const line of wrappedNotes) {
    ctx.fillText(line, padX + 18, ny);
    ny += 20;
  }

  y += notesH + 28;

  // Tanda Tangan
  const leftSignX = padX + 130;
  const rightSignX = width - padX - 130;
  const todayLabel = formatDateIndo(new Date().toISOString().split("T")[0]);

  ctx.textAlign = "center";
  ctx.fillStyle = "#334155";
  ctx.font = "600 13px Arial, Helvetica, sans-serif";
  ctx.fillText("Pihak Pertama (Pemilik),", leftSignX, y + 20);
  ctx.fillText(`Pontianak, ${todayLabel}`, rightSignX, y + 4);
  ctx.fillText("Pihak Kedua (Mandor Lapangan),", rightSignX, y + 22);

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftSignX - 105, y + 98);
  ctx.lineTo(leftSignX + 105, y + 98);
  ctx.moveTo(rightSignX - 105, y + 98);
  ctx.lineTo(rightSignX + 105, y + 98);
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 13.5px Arial, Helvetica, sans-serif";
  ctx.fillText("Nahel Al Fath Ichida", leftSignX, y + 118);
  ctx.fillText("Kepala Tukang / Mandor", rightSignX, y + 118);

  return canvas;
}

/**
 * Menghasilkan Data URL PNG pratinjau lembar Rekapitulasi Pembayaran Mingguan Jasa Bangun.
 */
export function renderLaborRecapPngDataUrl(payload: LaborRecapPngPayload): string {
  const canvas = buildLaborRecapCanvas(payload);
  return canvas.toDataURL("image/png");
}

/**
 * Mengekspor lembar Rekapitulasi Pembayaran Mingguan Jasa Bangun ke file .png resolusi tinggi (2x).
 */
export async function exportLaborRecapPng(payload: LaborRecapPngPayload): Promise<void> {
  const canvas = buildLaborRecapCanvas(payload);
  await downloadCanvasAsPng(
    canvas,
    "Rekapitulasi-Pembayaran-Mingguan-Jasa-Bangun.png"
  );
}

/**
 * Merender lembar Rekapitulasi Keuangan & Anggaran Proyek (RAB vs Realisasi) ke elemen Canvas (2x).
 */
function buildProjectRecapCanvas(
  payload: ProjectFinancialRecapPngPayload
): HTMLCanvasElement {
  const scale = 2;
  const width = 1080;
  const padX = 44;
  const contentW = width - padX * 2;
  const headerH = 48;
  const rowH = 38;
  const rows = payload.categories;
  const tableRowsCount = Math.max(1, rows.length);
  const tableH = headerH + tableRowsCount * rowH + rowH; // +1 for total row

  const topHeaderH = 112;
  const kpiGridH = 152;
  const signaturesH = 132;
  const totalHeight =
    40 + topHeaderH + 18 + kpiGridH + 24 + 34 + tableH + 28 + signaturesH + 30;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak didukung di browser ini.");

  ctx.scale(scale, scale);

  // Clean white paper canvas
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, totalHeight);

  let y = 40;
  const todayLabel = formatDateIndo(new Date().toISOString().split("T")[0]);

  // Document Header
  ctx.textAlign = "center";
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 22px Arial, Helvetica, sans-serif";
  ctx.fillText("LEMBAR REKAPITULASI KEUANGAN & ANGGARAN PROYEK", width / 2, y + 22);

  ctx.fillStyle = "#237227";
  ctx.font = "800 16px Arial, Helvetica, sans-serif";
  ctx.fillText("BANGUN RUMAH NAHEL", width / 2, y + 48);

  ctx.fillStyle = "#475569";
  ctx.font = "500 12.5px Arial, Helvetica, sans-serif";
  ctx.fillText(
    `Jl. Petani Gg. Ibrahim, Kota Pontianak • Dicetak: ${todayLabel}`,
    width / 2,
    y + 72
  );

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(padX, y + 92);
  ctx.lineTo(width - padX, y + 92);
  ctx.stroke();

  y += topHeaderH + 18;

  // 2x3 KPI Summary Cards
  const kpiCards: { label: string; value: string; sub: string; color: string; bg: string }[] = [
    {
      label: "BIAYA KONSTRUKSI TERPAKAI",
      value: formatRupiah(payload.actualConstructionCost),
      sub: `${payload.utilizationPercent.toFixed(1).replace(".", ",")}% dari RAB (${payload.totalTransactions} transaksi)`,
      color: "#18291B",
      bg: "#FAF8F1",
    },
    {
      label: "ANGGARAN DISETUJUI (RAB)",
      value: formatRupiah(payload.approvedBudget),
      sub: `Batas pesimis: ${formatRupiah(payload.pessimisticBudget)}`,
      color: "#18291B",
      bg: "#FAF8F1",
    },
    {
      label: payload.remainingBudget >= 0 ? "SISA ANGGARAN" : "MELEBIHI ANGGARAN",
      value: formatRupiah(Math.abs(payload.remainingBudget)),
      sub: payload.remainingBudget >= 0 ? "Dalam batas anggaran RAB" : "Perlu evaluasi anggaran",
      color: payload.remainingBudget >= 0 ? "#237227" : "#B91C1C",
      bg: payload.remainingBudget >= 0 ? "#EAF4EC" : "#FEF2F2",
    },
    {
      label: "SALDO KAS PROYEK (BCA AUDI)",
      value: formatRupiah(payload.availableCashBalance),
      sub: `Total masuk: ${formatRupiah(payload.totalIncome)}`,
      color: payload.availableCashBalance >= 0 ? "#237227" : "#B91C1C",
      bg: "#FAF8F1",
    },
    {
      label: "TAGIHAN BELUM DIBAYAR (BON)",
      value: formatRupiah(payload.outstandingUnpaidTotal),
      sub: payload.unpaidCount > 0 ? `${payload.unpaidCount} tagihan aktif` : "Semua tagihan lunas",
      color: payload.outstandingUnpaidTotal > 0 ? "#855200" : "#18291B",
      bg: payload.outstandingUnpaidTotal > 0 ? "#FFF6DF" : "#FAF8F1",
    },
    {
      label: "REALISASI ANGGARAN",
      value: `${payload.utilizationPercent.toFixed(1).replace(".", ",")}%`,
      sub: "Dihitung dinamis dari transaksi tercatat",
      color: "#237227",
      bg: "#EAF4EC",
    },
  ];

  const cardGap = 14;
  const cardW = (contentW - cardGap * 2) / 3;
  const cardH = 68;

  kpiCards.forEach((card, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cx = padX + col * (cardW + cardGap);
    const cy = y + row * (cardH + 14);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 10);
    ctx.fillStyle = card.bg;
    ctx.fill();
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#475569";
    ctx.font = "700 10px Arial, Helvetica, sans-serif";
    ctx.fillText(card.label, cx + 14, cy + 20);

    ctx.fillStyle = card.color;
    ctx.font = "900 16px Consolas, monospace";
    ctx.fillText(card.value, cx + 14, cy + 43);

    ctx.fillStyle = "#64748b";
    ctx.font = "500 10.5px Arial, Helvetica, sans-serif";
    ctx.fillText(card.sub, cx + 14, cy + 59);
  });

  y += kpiGridH + 24;

  // Section heading for table
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 13.5px Arial, Helvetica, sans-serif";
  ctx.fillText("RINCIAN REALISASI VS ANGGARAN PER KATEGORI", padX, y + 18);
  y += 34;

  const columns: { label: string; ratio: number; align: "left" | "center" | "right" }[] = [
    { label: "NO", ratio: 0.05, align: "center" },
    { label: "KATEGORI PEKERJAAN", ratio: 0.33, align: "left" },
    { label: "TRX", ratio: 0.06, align: "center" },
    { label: "ANGGARAN RAB (Rp)", ratio: 0.16, align: "right" },
    { label: "REALISASI (Rp)", ratio: 0.16, align: "right" },
    { label: "SISA / LEBIH (Rp)", ratio: 0.16, align: "right" },
    { label: "%", ratio: 0.08, align: "center" },
  ];

  // Table header
  let colX = padX;
  ctx.fillStyle = "#EAF4EC";
  ctx.fillRect(padX, y, contentW, headerH);
  for (const col of columns) {
    const colW = contentW * col.ratio;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.strokeRect(colX, y, colW, headerH);

    ctx.fillStyle = "#18291B";
    ctx.font = "700 10.5px Arial, Helvetica, sans-serif";
    ctx.textAlign = col.align === "left" ? "left" : "center";
    const tx = col.align === "left" ? colX + 10 : colX + colW / 2;
    ctx.fillText(col.label, tx, y + 28);
    colX += colW;
  }
  y += headerH;

  // Category rows
  if (rows.length === 0) {
    ctx.strokeStyle = "#cbd5e1";
    ctx.strokeRect(padX, y, contentW, rowH);
    ctx.fillStyle = "#64748b";
    ctx.textAlign = "center";
    ctx.font = "500 12.5px Arial, Helvetica, sans-serif";
    ctx.fillText("Belum ada kategori anggaran terdaftar.", width / 2, y + 23);
    y += rowH;
  } else {
    rows.forEach((r, idx) => {
      const vals = [
        String(idx + 1),
        r.category,
        String(r.transactionCount),
        stripRupiahPrefix(r.approvedBudget),
        stripRupiahPrefix(r.actualCost),
        r.remaining >= 0
          ? stripRupiahPrefix(r.remaining)
          : `-${stripRupiahPrefix(Math.abs(r.remaining))}`,
        `${r.utilizationPercent}%`,
      ];

      colX = padX;
      for (let c = 0; c < columns.length; c++) {
        const col = columns[c];
        const colW = contentW * col.ratio;
        if (idx % 2 === 1) {
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(colX, y, colW, rowH);
        }
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.strokeRect(colX, y, colW, rowH);

        if (c === 5) {
          ctx.fillStyle = r.remaining < 0 ? "#B91C1C" : "#237227";
          ctx.font = "700 12px Consolas, monospace";
        } else if (c === 4) {
          ctx.fillStyle = "#0f172a";
          ctx.font = "700 12px Consolas, monospace";
        } else if (c === 3) {
          ctx.fillStyle = "#334155";
          ctx.font = "500 12px Consolas, monospace";
        } else if (c === 1) {
          ctx.fillStyle = "#0f172a";
          ctx.font = "600 12px Arial, Helvetica, sans-serif";
        } else {
          ctx.fillStyle = "#334155";
          ctx.font = "600 11.5px Arial, Helvetica, sans-serif";
        }

        if (col.align === "right") {
          ctx.textAlign = "right";
          ctx.fillText(vals[c], colX + colW - 10, y + 23);
        } else if (col.align === "left") {
          ctx.textAlign = "left";
          let label = vals[c];
          while (label.length > 5 && ctx.measureText(label).width > colW - 18) {
            label = label.slice(0, -2) + "…";
          }
          ctx.fillText(label, colX + 10, y + 23);
        } else {
          ctx.textAlign = "center";
          ctx.fillText(vals[c], colX + colW / 2, y + 23);
        }
        colX += colW;
      }
      y += rowH;
    });
  }

  // Total Row
  const totalVals = [
    "",
    "TOTAL KESELURUHAN",
    String(payload.totalTransactions),
    stripRupiahPrefix(payload.approvedBudget),
    stripRupiahPrefix(payload.actualConstructionCost),
    payload.remainingBudget >= 0
      ? stripRupiahPrefix(payload.remainingBudget)
      : `-${stripRupiahPrefix(Math.abs(payload.remainingBudget))}`,
    `${payload.utilizationPercent.toFixed(1).replace(".", ",")}%`,
  ];

  colX = padX;
  ctx.fillStyle = "#EAF4EC";
  ctx.fillRect(padX, y, contentW, rowH);
  for (let c = 0; c < columns.length; c++) {
    const col = columns[c];
    const colW = contentW * col.ratio;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(colX, y, colW, rowH);

    ctx.fillStyle =
      c === 5 && payload.remainingBudget < 0 ? "#B91C1C" : "#1E6322";
    ctx.font =
      c >= 3 && c <= 5
        ? "900 12.5px Consolas, monospace"
        : "800 12px Arial, Helvetica, sans-serif";

    if (col.align === "right") {
      ctx.textAlign = "right";
      ctx.fillText(totalVals[c], colX + colW - 10, y + 23);
    } else if (col.align === "left") {
      ctx.textAlign = "left";
      ctx.fillText(totalVals[c], colX + 10, y + 23);
    } else {
      ctx.textAlign = "center";
      ctx.fillText(totalVals[c], colX + colW / 2, y + 23);
    }
    colX += colW;
  }
  y += rowH + 28;

  // Footer Signature
  const signX = width - padX - 140;
  ctx.textAlign = "center";
  ctx.fillStyle = "#334155";
  ctx.font = "600 12.5px Arial, Helvetica, sans-serif";
  ctx.fillText(`Pontianak, ${todayLabel}`, signX, y + 12);
  ctx.fillText("Pemilik Proyek,", signX, y + 30);

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(signX - 105, y + 92);
  ctx.lineTo(signX + 105, y + 92);
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 13px Arial, Helvetica, sans-serif";
  ctx.fillText("Nahel Al Fath Ichida", signX, y + 112);

  return canvas;
}

export function renderProjectRecapPngDataUrl(
  payload: ProjectFinancialRecapPngPayload
): string {
  const canvas = buildProjectRecapCanvas(payload);
  return canvas.toDataURL("image/png");
}

export async function exportProjectRecapPng(
  payload: ProjectFinancialRecapPngPayload
): Promise<void> {
  const canvas = buildProjectRecapCanvas(payload);
  const dateTag = new Date().toISOString().split("T")[0];
  await downloadCanvasAsPng(
    canvas,
    sanitizePngFilename(`Rekapitulasi-Keuangan-Bangun-Rumah-Nahel-${dateTag}`)
  );
}

/**
 * Mengekspor Kuitansi (KJ / KW) ke file .png resolusi tinggi (2x).
 */
export async function exportReceiptPng(payload: ReceiptPngPayload): Promise<void> {
  const {
    item,
    receiptType,
    receiptNo,
    payerName,
    receiverName,
    paymentMethod,
    periodText,
    laborBreakdownText,
    terbilangText,
  } = payload;
  const isKJ = receiptType === "KJ";
  const isBon = item.paymentStatus === "Bon / Tempo";

  const scale = 2;
  const width = 960;
  const outerMargin = 28;
  const innerMargin = 44;
  const innerPadX = 28;
  const contentLeft = innerMargin + innerPadX;
  const contentRight = width - innerMargin - innerPadX;
  const labelW = 195;
  const valueLeft = contentLeft + labelW;
  const valueMaxW = contentRight - valueLeft;
  const prefixedValueMaxW = valueMaxW - 14;

  // Gunakan kanvas sementara untuk mengukur tinggi teks yang terbungkus (wrap)
  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");
  if (!mCtx) throw new Error("Canvas 2D tidak didukung di browser ini.");

  mCtx.font = "700 14.5px Arial, Helvetica, sans-serif";
  const payerLines = wrapCanvasText(mCtx, payerName, prefixedValueMaxW);

  mCtx.font = "italic 700 14px Arial, Helvetica, sans-serif";
  const terbilangLines = wrapCanvasText(mCtx, `# ${terbilangText} #`, valueMaxW - 24);

  mCtx.font = "700 14.5px Arial, Helvetica, sans-serif";
  const paymentMainLine = isKJ ? "Upah tenaga kerja pembangunan rumah" : item.itemName;
  const paymentLines = wrapCanvasText(mCtx, paymentMainLine, prefixedValueMaxW);

  const kwDetailsRaw: string[] = !isKJ
    ? [
        `• Rincian: ${item.qty} ${item.unit} × ${formatRupiah(item.unitPrice)}`,
        `• Pos Anggaran: ${item.category || "-"}`,
        ...(item.notes ? [`• Catatan: ${item.notes}`] : []),
      ]
    : [];
  mCtx.font = "500 12.5px Arial, Helvetica, sans-serif";
  const kwDetailLines: string[] = [];
  for (const det of kwDetailsRaw) {
    const wrapped = wrapCanvasText(mCtx, det, valueMaxW - 12);
    wrapped.forEach((line, idx) => {
      kwDetailLines.push(idx === 0 ? line : `  ${line}`);
    });
  }

  mCtx.font = "700 14px Arial, Helvetica, sans-serif";
  const periodLines = isKJ ? wrapCanvasText(mCtx, periodText, prefixedValueMaxW) : [];

  mCtx.font = "700 14px Consolas, monospace";
  const breakdownLines = isKJ
    ? wrapCanvasText(mCtx, laborBreakdownText, prefixedValueMaxW)
    : [];

  mCtx.font = "700 14px Arial, Helvetica, sans-serif";
  const receiverLines = wrapCanvasText(
    mCtx,
    `${receiverName} (${paymentMethod})`,
    prefixedValueMaxW
  );

  mCtx.font = "700 12.5px Arial, Helvetica, sans-serif";
  const signLeftLines = wrapCanvasText(
    mCtx,
    payerName.replace(" (Pihak Pertama)", ""),
    170
  );
  const signRightLines = wrapCanvasText(
    mCtx,
    receiverName.replace(" (Pihak Kedua)", ""),
    170
  );
  const signNameExtraH = Math.max(signLeftLines.length, signRightLines.length) * 16;

  // Hitung tinggi persis sesuai increment y saat menggambar
  const topPad = 28;
  const headerH = 84;
  const headerGap = 16;
  const rowPayerH = 14 + payerLines.length * 20 + 12;
  const tBoxH = Math.max(40, terbilangLines.length * 20 + 18);
  const rowTerbilangH = tBoxH + 16;
  const rowPaymentH = 14 + paymentLines.length * 20 + kwDetailLines.length * 18 + 12;
  const rowPeriodH = isKJ ? 14 + periodLines.length * 20 + 12 : 0;
  const rowBreakdownH = isKJ ? 14 + breakdownLines.length * 20 + 12 : 0;
  const rowReceiverH = 14 + receiverLines.length * 20 + 14;
  const footerTopGap = 18;
  const footerBodyH = Math.max(110, 88 + signNameExtraH);
  const bottomPad = 26;

  const innerContentH =
    topPad +
    headerH +
    headerGap +
    rowPayerH +
    rowTerbilangH +
    rowPaymentH +
    rowPeriodH +
    rowBreakdownH +
    rowReceiverH +
    footerTopGap +
    footerBodyH +
    bottomPad;

  const height = innerMargin * 2 + innerContentH;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak didukung di browser ini.");

  ctx.scale(scale, scale);

  // Latar belakang putih bersih
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Bingkai ganda kuitansi
  drawRoundedRect(
    ctx,
    outerMargin,
    outerMargin,
    width - outerMargin * 2,
    height - outerMargin * 2,
    12
  );
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawRoundedRect(
    ctx,
    innerMargin,
    innerMargin,
    width - innerMargin * 2,
    height - innerMargin * 2,
    8
  );
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  let y = innerMargin + topPad;

  // Header Kop Kuitansi
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 21px Arial, Helvetica, sans-serif";
  ctx.fillText(
    isKJ ? "KUITANSI PEMBAYARAN JASA" : "KUITANSI PEMBAYARAN",
    contentLeft,
    y + 18
  );

  ctx.fillStyle = "#334155";
  ctx.font = "700 13.5px Arial, Helvetica, sans-serif";
  ctx.fillText("Proyek Pembangunan Rumah Tinggal Nahel Al Fath", contentLeft, y + 40);

  ctx.fillStyle = "#64748b";
  ctx.font = "500 11.5px Arial, Helvetica, sans-serif";
  ctx.fillText(
    "Jl. Petani Gg. Ibrahim, Kec. Pontianak Kota, Kota Pontianak, Kalimantan Barat",
    contentLeft,
    y + 59
  );

  // Badge No. Kuitansi & Tanggal di kanan
  ctx.font = "900 15px Consolas, monospace";
  const badgeTextW = ctx.measureText(receiptNo).width;
  const badgeW = Math.max(110, badgeTextW + 28);
  const badgeX = contentRight - badgeW;
  drawRoundedRect(ctx, badgeX, y + 2, badgeW, 30, 6);
  ctx.fillStyle = isKJ ? "#fef3c7" : "#f1f5f9";
  ctx.fill();
  ctx.strokeStyle = isKJ ? "#f59e0b" : "#cbd5e1";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = isKJ ? "#92400e" : "#0f172a";
  ctx.fillText(receiptNo, badgeX + badgeW / 2, y + 22);

  ctx.textAlign = "right";
  ctx.fillStyle = "#475569";
  ctx.font = "700 12px Arial, Helvetica, sans-serif";
  ctx.fillText(`Tanggal: ${formatDateIndo(item.date)}`, contentRight, y + 52);

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(contentLeft, y + headerH - 8);
  ctx.lineTo(contentRight, y + headerH - 8);
  ctx.stroke();

  y += headerH + headerGap;

  // Helper menggambar baris label + isi + garis putus-putus
  const drawDashedBottom = (lineY: number) => {
    ctx.save();
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(valueLeft, lineY);
    ctx.lineTo(contentRight, lineY);
    ctx.stroke();
    ctx.restore();
  };

  const drawLabel = (label: string, rowY: number) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#475569";
    ctx.font = "700 11.5px Arial, Helvetica, sans-serif";
    ctx.fillText(label, contentLeft, rowY);
  };

  // 1. Telah Terima Dari
  drawLabel("TELAH TERIMA DARI", y + 14);
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 14.5px Arial, Helvetica, sans-serif";
  let payerY = y + 14;
  for (let i = 0; i < payerLines.length; i++) {
    const prefix = i === 0 ? ": " : "  ";
    ctx.fillText(`${prefix}${payerLines[i]}`, valueLeft, payerY);
    payerY += 20;
  }
  drawDashedBottom(payerY - 4);
  y = payerY + 12;

  // 2. Uang Sejumlah (Terbilang Box)
  drawLabel("UANG SEJUMLAH", y + 20);
  drawRoundedRect(ctx, valueLeft, y, valueMaxW, tBoxH, 8);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#1e293b";
  ctx.font = "italic 700 14px Arial, Helvetica, sans-serif";
  for (let i = 0; i < terbilangLines.length; i++) {
    ctx.fillText(terbilangLines[i], valueLeft + 12, y + 22 + i * 20);
  }
  y += rowTerbilangH;

  // 3. Untuk Pembayaran
  drawLabel("UNTUK PEMBAYARAN", y + 14);
  let py = y + 14;
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 14.5px Arial, Helvetica, sans-serif";
  for (let i = 0; i < paymentLines.length; i++) {
    const prefix = i === 0 ? ": " : "  ";
    ctx.fillText(`${prefix}${paymentLines[i]}`, valueLeft, py);
    py += 20;
  }
  if (kwDetailLines.length > 0) {
    ctx.fillStyle = "#475569";
    ctx.font = "500 12.5px Arial, Helvetica, sans-serif";
    for (const det of kwDetailLines) {
      ctx.fillText(det, valueLeft + 10, py);
      py += 18;
    }
  }
  drawDashedBottom(py - 4);
  y = py + 12;

  // 4. Baris Khusus KJ (Periode & Rincian)
  if (isKJ) {
    drawLabel("PERIODE PEKERJAAN", y + 14);
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 14px Arial, Helvetica, sans-serif";
    let perY = y + 14;
    for (let i = 0; i < periodLines.length; i++) {
      const prefix = i === 0 ? ": " : "  ";
      ctx.fillText(`${prefix}${periodLines[i]}`, valueLeft, perY);
      perY += 20;
    }
    drawDashedBottom(perY - 4);
    y = perY + 12;

    drawLabel("DENGAN RINCIAN", y + 14);
    ctx.fillStyle = "#047857";
    ctx.font = "700 14px Consolas, monospace";
    let by = y + 14;
    for (let i = 0; i < breakdownLines.length; i++) {
      const prefix = i === 0 ? ": " : "  ";
      ctx.fillText(`${prefix}${breakdownLines[i]}`, valueLeft, by);
      by += 20;
    }
    drawDashedBottom(by - 4);
    y = by + 12;
  }

  // 5. Penerima
  drawLabel(isKJ ? "PENERIMA JASA" : "PENERIMA / VENDOR", y + 14);
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 14px Arial, Helvetica, sans-serif";
  let ry = y + 14;
  for (let i = 0; i < receiverLines.length; i++) {
    const prefix = i === 0 ? ": " : "  ";
    ctx.fillText(`${prefix}${receiverLines[i]}`, valueLeft, ry);
    ry += 20;
  }
  drawDashedBottom(ry - 4);
  y = ry + 14;

  // Garis pemisah footer
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(contentLeft, y);
  ctx.lineTo(contentRight, y);
  ctx.stroke();

  y += footerTopGap;

  // Kotak Nominal Total (Kiri Bawah)
  const amountFormatted = formatRupiah(item.totalPrice);
  ctx.font = "900 22px Consolas, monospace";
  const amountTextW = ctx.measureText(amountFormatted).width;
  const amountBoxW = Math.max(260, Math.min(350, amountTextW + 36));
  const amountBoxH = 66;
  drawRoundedRect(ctx, contentLeft, y, amountBoxW, amountBoxH, 8);
  ctx.fillStyle = "#0f172a";
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#34d399";
  ctx.font = "700 10.5px Arial, Helvetica, sans-serif";
  ctx.fillText("TERBILANG ANGKA (TOTAL):", contentLeft + 16, y + 22);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 22px Consolas, monospace";
  ctx.fillText(amountFormatted, contentLeft + 16, y + 50);

  // Stempel LUNAS / BON
  const stampText = isBon ? "BON / TEMPO" : "LUNAS";
  const stampW = isBon ? 132 : 88;
  drawRoundedRect(ctx, contentLeft, y + amountBoxH + 10, stampW, 28, 6);
  ctx.fillStyle = isBon ? "#fef3c7" : "#ecfdf5";
  ctx.fill();
  ctx.strokeStyle = isBon ? "#d97706" : "#059669";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = isBon ? "#b45309" : "#047857";
  ctx.font = "900 12px Arial, Helvetica, sans-serif";
  ctx.fillText(stampText, contentLeft + stampW / 2, y + amountBoxH + 29);

  // Tanda Tangan (Kanan Bawah)
  const signLeftX = contentRight - 290;
  const signRightX = contentRight - 95;

  ctx.textAlign = "center";
  ctx.fillStyle = "#475569";
  ctx.font = "600 12px Arial, Helvetica, sans-serif";
  ctx.fillText(
    isKJ ? "Pihak Pertama (Pemilik)," : "Yang Menyerahkan,",
    signLeftX,
    y + 18
  );
  ctx.fillText(`Pontianak, ${formatDateIndo(item.date)}`, signRightX, y + 4);
  ctx.fillText(
    isKJ ? "Pihak Kedua (Penerima)," : "Penerima,",
    signRightX,
    y + 20
  );

  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(signLeftX - 80, y + 84);
  ctx.lineTo(signLeftX + 80, y + 84);
  ctx.moveTo(signRightX - 80, y + 84);
  ctx.lineTo(signRightX + 80, y + 84);
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 12.5px Arial, Helvetica, sans-serif";
  signLeftLines.forEach((line, idx) => {
    ctx.fillText(line, signLeftX, y + 102 + idx * 16);
  });
  signRightLines.forEach((line, idx) => {
    ctx.fillText(line, signRightX, y + 102 + idx * 16);
  });

  await downloadCanvasAsPng(canvas, sanitizePngFilename(`Kuitansi-${receiptNo}`));
}
