import { ExpenseItem } from "@/types/expense";
import { formatDateDMonthY, formatDateIndo, formatRupiah } from "./utils";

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

function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Gagal membuat file PNG dari kanvas."));
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        resolve();
      },
      "image/png",
      1
    );
  });
}

/**
 * Mengekspor lembar Rekapitulasi Pembayaran Mingguan Jasa Bangun ke file .png resolusi tinggi (2x).
 */
export async function exportLaborRecapPng(payload: LaborRecapPngPayload): Promise<void> {
  const scale = 2;
  const width = 1080;
  const padX = 44;
  const contentW = width - padX * 2;
  const rowH = 38;
  const headerH = 54;
  const tableRowsCount = Math.max(1, payload.rows.length);
  const tableH = headerH + tableRowsCount * rowH;

  // Hitung tinggi total dokumen secara akurat
  const topHeaderH = 112;
  const summaryH = 196;
  const notesH = 108;
  const signaturesH = 148;
  const totalHeight = 40 + topHeaderH + 20 + tableH + 24 + summaryH + 18 + notesH + 28 + signaturesH + 36;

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
        formatRupiah(r.ratePerWorker).replace("Rp ", ""),
        formatRupiah(r.totalWage).replace("Rp ", ""),
        formatRupiah(r.cumulativePayment).replace("Rp ", ""),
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
      label: "Plafon Maksimal Selama Proyek Berjalan (80% Kontrak):",
      value: `${formatRupiah(payload.maxAllowable80)} (Sisa Plafon: ${formatRupiah(payload.remainingAllowable)})`,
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
  ctx.fillText(
    "• Pembayaran upah tenaga kerja dilakukan secara mingguan setiap hari Sabtu berdasarkan opname progres.",
    padX + 18,
    y + 49
  );
  ctx.fillText(
    `• Akumulasi nilai maksimal yang dapat dibayarkan selama proyek berjalan adalah 80% dari nilai kontrak (${formatRupiah(payload.maxAllowable80)}).`,
    padX + 18,
    y + 70
  );
  ctx.fillText(
    `• Sisa 20% (${formatRupiah(payload.retention20)}) ditahan sebagai retensi dan dilunasi setelah serah terima pekerjaan selesai 100%.`,
    padX + 18,
    y + 91
  );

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

  await downloadCanvasAsPng(
    canvas,
    "Rekapitulasi-Pembayaran-Mingguan-Jasa-Bangun.png"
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

  // Gunakan kanvas sementara untuk mengukur tinggi teks yang terbungkus (wrap)
  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");
  if (!mCtx) throw new Error("Canvas 2D tidak didukung di browser ini.");

  mCtx.font = "italic 700 14px Arial, Helvetica, sans-serif";
  const terbilangLines = wrapCanvasText(mCtx, `# ${terbilangText} #`, valueMaxW - 24);

  mCtx.font = "700 14px Arial, Helvetica, sans-serif";
  const paymentMainLine = isKJ ? "Upah tenaga kerja pembangunan rumah" : item.itemName;
  const paymentLines = wrapCanvasText(mCtx, paymentMainLine, valueMaxW);

  const kwDetails: string[] = !isKJ
    ? [
        `• Rincian: ${item.qty} ${item.unit} × ${formatRupiah(item.unitPrice)}`,
        `• Pos Anggaran: ${item.category || "-"}`,
        ...(item.notes ? [`• Catatan: ${item.notes}`] : []),
      ]
    : [];

  mCtx.font = "700 14px Consolas, monospace";
  const breakdownLines = isKJ
    ? wrapCanvasText(mCtx, laborBreakdownText, valueMaxW)
    : [];

  mCtx.font = "700 14px Arial, Helvetica, sans-serif";
  const receiverLines = wrapCanvasText(
    mCtx,
    `${receiverName} (${paymentMethod})`,
    valueMaxW
  );

  // Hitung tinggi masing-masing bagian
  const headerH = 84;
  const rowPayerH = 38;
  const rowTerbilangH = Math.max(44, terbilangLines.length * 20 + 20) + 12;
  const rowPaymentH =
    paymentLines.length * 20 + kwDetails.length * 18 + 18;
  const rowPeriodH = isKJ ? 38 : 0;
  const rowBreakdownH = isKJ ? Math.max(38, breakdownLines.length * 20 + 18) : 0;
  const rowReceiverH = Math.max(38, receiverLines.length * 20 + 16);
  const footerH = 142;

  const innerContentH =
    26 +
    headerH +
    20 +
    rowPayerH +
    rowTerbilangH +
    rowPaymentH +
    rowPeriodH +
    rowBreakdownH +
    rowReceiverH +
    16 +
    footerH +
    22;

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

  let y = innerMargin + 28;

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

  y += headerH + 16;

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
  ctx.fillText(`: ${payerName}`, valueLeft, y + 14);
  drawDashedBottom(y + 24);
  y += rowPayerH;

  // 2. Uang Sejumlah (Terbilang Box)
  drawLabel("UANG SEJUMLAH", y + 20);
  const tBoxH = Math.max(40, terbilangLines.length * 20 + 18);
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
  y += tBoxH + 16;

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
  if (kwDetails.length > 0) {
    ctx.fillStyle = "#475569";
    ctx.font = "500 12.5px Arial, Helvetica, sans-serif";
    for (const det of kwDetails) {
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
    ctx.fillText(`: ${periodText}`, valueLeft, y + 14);
    drawDashedBottom(y + 24);
    y += rowPeriodH;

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

  y += 18;

  // Kotak Nominal Total (Kiri Bawah)
  const amountBoxW = 280;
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
  ctx.fillText(formatRupiah(item.totalPrice), contentLeft + 16, y + 50);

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
  const signLeftX = contentRight - 295;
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
  ctx.fillText(
    payerName.replace(" (Pihak Pertama)", ""),
    signLeftX,
    y + 102
  );
  ctx.fillText(
    receiverName.replace(" (Pihak Kedua)", ""),
    signRightX,
    y + 102
  );

  await downloadCanvasAsPng(canvas, sanitizePngFilename(`Kuitansi-${receiptNo}`));
}
