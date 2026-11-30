import { NextResponse } from "next/server";

interface GeminiReceiptResponse {
  vendor?: string;
  date?: string;
  paymentStatus?: "Lunas" | "Bon / Tempo";
  rawText?: string;
  items?: {
    itemName?: string;
    qty?: number;
    unit?: string;
    unitPrice?: number;
    totalPrice?: number;
  }[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      imageDataUrl?: string;
      apiKey?: string;
      fallbackDate?: string;
    };

    const apiKey = (body.apiKey || "").trim() || process.env.GEMINI_API_KEY || "";
    if (!apiKey) {
      return NextResponse.json(
        {
          status: "no_key",
          message:
            "Gemini API Key belum diatur. Gunakan mode OCR Browser (Gratis) atau masukkan API Key Gemini.",
        },
        { status: 400 }
      );
    }

    const imageDataUrl = body.imageDataUrl || "";
    const dataMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(imageDataUrl);
    if (!dataMatch) {
      return NextResponse.json(
        { status: "error", message: "Format gambar nota tidak valid." },
        { status: 400 }
      );
    }

    const mimeType = dataMatch[1];
    const base64Data = dataMatch[2];
    const fallbackDate = body.fallbackDate || new Date().toISOString().split("T")[0];

    const prompt = `Baca foto nota/struk belanja bahan bangunan Indonesia ini dengan teliti (termasuk tulisan tangan jika ada).
Ekstrak menjadi JSON valid SAJA tanpa markdown dengan struktur:
{
  "vendor": "nama toko atau kosong jika tidak ada",
  "date": "YYYY-MM-DD (pakai ${fallbackDate} jika tanggal tidak terlihat)",
  "paymentStatus": "Lunas" atau "Bon / Tempo",
  "rawText": "transkrip singkat isi nota",
  "items": [
    {
      "itemName": "nama barang/jasa",
      "qty": 1,
      "unit": "pcs/sak/btg/kg/pick up/ls/paket/dll",
      "unitPrice": 0,
      "totalPrice": 0
    }
  ]
}
Aturan penting:
- Jangan masukkan baris Subtotal, Total, Tunai, Kembalian, atau PPN ke dalam array items.
- Pastikan angka dalam Rupiah bulat (contoh: 82rb -> 82000).
- Jika harga satuan kosong tapi total ada, hitung unitPrice = Math.round(totalPrice / qty).`;

    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
      }
    );

    const json = (await apiRes.json()) as {
      error?: { message?: string };
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };

    if (!apiRes.ok || json.error) {
      return NextResponse.json(
        {
          status: "error",
          message:
            json.error?.message || "Gagal memanggil Gemini Vision API.",
        },
        { status: apiRes.status || 500 }
      );
    }

    const rawOutput = json.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const cleanedJson = rawOutput
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/g, "")
      .trim();
    const parsed = JSON.parse(cleanedJson) as GeminiReceiptResponse;

    return NextResponse.json({
      status: "success",
      data: parsed,
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        message:
          err instanceof Error ? err.message : "Terjadi kesalahan saat membaca nota.",
      },
      { status: 500 }
    );
  }
}
