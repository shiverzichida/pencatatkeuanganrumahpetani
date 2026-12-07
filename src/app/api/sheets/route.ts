import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";

const DEFAULT_APPS_SCRIPT_URL =
  process.env.GOOGLE_SCRIPT_URL ||
  "https://script.google.com/macros/s/AKfycbwIJPWHwKL36YxZ6mPNo6gS8Rwu_mBOxT5qoB5to0l0AJV4qZLrZWoo4QmbzYxXHRuU_w/exec";

const GUEST_ALLOWED_ACTIONS = new Set(["add"]);

function resolveTargetScriptUrl(candidate: string | null | undefined, isAdmin: boolean): string {
  const trimmed = (candidate || "").trim();
  if (
    isAdmin &&
    trimmed &&
    /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return DEFAULT_APPS_SCRIPT_URL;
}

export async function GET(request: Request) {
  try {
    const user = getSessionUserFromRequest(request);
    const isAdmin = Boolean(user);
    const { searchParams } = new URL(request.url);
    const targetUrl = resolveTargetScriptUrl(searchParams.get("scriptUrl"), isAdmin);

    const upstream = await fetch(targetUrl, {
      method: "GET",
      cache: "no-store",
    });
    const text = await upstream.text();
    const json = JSON.parse(text) as {
      status?: string;
      data?: unknown[];
      budgets?: unknown[];
      incomes?: Array<Record<string, unknown>>;
      message?: string;
    };

    if (!isAdmin && Array.isArray(json.incomes)) {
      // Keep aggregate cash balance accurate while masking private income descriptions/notes
      json.incomes = json.incomes.map((inc) => ({
        id: inc.id,
        date: inc.date,
        account: inc.account,
        amount: inc.amount,
        category: inc.category,
        isInternalTransfer: inc.isInternalTransfer,
        description: "Pemasukan Terproteksi",
        notes: "",
      }));
    }

    return NextResponse.json({
      ...json,
      role: isAdmin ? "admin" : "guest",
    });
  } catch (err) {
    console.error("Proxy GET /api/sheets error", err);
    return NextResponse.json(
      {
        status: "error",
        message: "Gagal memuat data dari Google Spreadsheet.",
      },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = getSessionUserFromRequest(request);
    const isAdmin = Boolean(user);
    const body = (await request.json()) as {
      scriptUrl?: string;
      action?: string;
      [key: string]: unknown;
    };

    const action = typeof body.action === "string" ? body.action.trim() : "add";
    if (!isAdmin && !GUEST_ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json(
        {
          status: "error",
          code: "ADMIN_REQUIRED",
          message: "Aksi ini khusus Admin. Silakan login terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    const targetUrl = resolveTargetScriptUrl(
      typeof body.scriptUrl === "string" ? body.scriptUrl : null,
      isAdmin
    );

    const forwardPayload = { ...body };
    delete forwardPayload.scriptUrl;

    const upstream = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(forwardPayload),
    });

    const text = await upstream.text();
    try {
      const json = JSON.parse(text);
      return NextResponse.json(json, { status: upstream.ok ? 200 : upstream.status });
    } catch {
      return NextResponse.json(
        {
          status: upstream.ok ? "success" : "error",
          raw: text,
        },
        { status: upstream.ok ? 200 : upstream.status }
      );
    }
  } catch (err) {
    console.error("Proxy POST /api/sheets error", err);
    return NextResponse.json(
      {
        status: "error",
        message: "Gagal mengirim perubahan ke Google Spreadsheet.",
      },
      { status: 502 }
    );
  }
}
