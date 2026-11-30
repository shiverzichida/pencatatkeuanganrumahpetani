export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal membaca file gambar."));
      }
    };
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Format gambar tidak didukung atau rusak."));
    img.src = src;
  });
}

async function resolveImageSource(source: File | string): Promise<{
  src: string;
  revokeAfter: boolean;
}> {
  if (typeof source === "string") {
    return { src: source, revokeAfter: false };
  }
  const objectUrl = URL.createObjectURL(source);
  return { src: objectUrl, revokeAfter: true };
}

/**
 * Memutar gambar 90/180/270 derajat di canvas (berguna jika foto nota miring).
 */
export async function rotateReceiptImage(
  source: File | string,
  degrees: 90 | 180 | 270 = 90
): Promise<string> {
  const { src, revokeAfter } = await resolveImageSource(source);
  try {
    const img = await loadImageElement(src);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak tersedia di browser ini.");

    const swap = degrees === 90 || degrees === 270;
    canvas.width = swap ? img.height : img.width;
    canvas.height = swap ? img.width : img.height;

    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);

    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    if (revokeAfter) URL.revokeObjectURL(src);
  }
}

/**
 * Mengompres gambar nota menjadi JPEG ringkas agar muat di LocalStorage dan sel Google Sheets (< 50.000 karakter).
 */
export async function compressReceiptImage(
  source: File | string,
  options: { maxDimension?: number; maxChars?: number } = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? 960;
  const maxChars = options.maxChars ?? 44000;
  const { src, revokeAfter } = await resolveImageSource(source);

  try {
    const img = await loadImageElement(src);
    let targetW = img.width || 800;
    let targetH = img.height || 800;

    if (Math.max(targetW, targetH) > maxDimension) {
      const ratio = maxDimension / Math.max(targetW, targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      if (typeof source === "string") return source;
      return await readFileAsDataUrl(source);
    }

    const render = (w: number, h: number, quality: number): string => {
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL("image/jpeg", quality);
    };

    const qualities = [0.78, 0.65, 0.52, 0.42];
    for (const q of qualities) {
      const out = render(targetW, targetH, q);
      if (out.length <= maxChars) return out;
    }

    // Jika masih terlalu besar, perkecil dimensi lebih lanjut
    for (const scale of [0.75, 0.55, 0.4]) {
      const w = Math.max(240, Math.round(targetW * scale));
      const h = Math.max(240, Math.round(targetH * scale));
      const out = render(w, h, 0.45);
      if (out.length <= maxChars) return out;
    }

    return render(Math.max(240, Math.round(targetW * 0.35)), Math.max(240, Math.round(targetH * 0.35)), 0.4);
  } finally {
    if (revokeAfter) URL.revokeObjectURL(src);
  }
}

/**
 * Menyiapkan gambar beresolusi jelas dan kontras tinggi (grayscale + contrast stretch) untuk OCR.
 */
export async function preprocessImageForOcr(source: File | string): Promise<string> {
  const { src, revokeAfter } = await resolveImageSource(source);
  try {
    const img = await loadImageElement(src);
    const maxDim = 1800;
    const minTarget = 1000;
    const longest = Math.max(img.width || 800, img.height || 800);

    let scale = 1;
    if (longest > maxDim) {
      scale = maxDim / longest;
    } else if (longest < minTarget) {
      scale = Math.min(2, minTarget / longest);
    }

    const w = Math.max(1, Math.round((img.width || 800) * scale));
    const h = Math.max(1, Math.round((img.height || 800) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      if (typeof source === "string") return source;
      return await readFileAsDataUrl(source);
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    // Hitung rentang luminansi (5th-95th approx via min/max) untuk auto-contrast
    let minLum = 255;
    let maxLum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < minLum) minLum = lum;
      if (lum > maxLum) maxLum = lum;
    }

    const range = Math.max(30, maxLum - minLum);
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const normalized = ((lum - minLum) / range) * 255;
      // Sedikit S-curve/contrast boost agar teks nota lebih tegas dari latar kertas
      const boosted = Math.min(255, Math.max(0, (normalized - 128) * 1.25 + 128));
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL("image/png");
  } finally {
    if (revokeAfter) URL.revokeObjectURL(src);
  }
}
