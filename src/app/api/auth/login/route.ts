import { NextResponse } from "next/server";
import {
  buildSessionCookie,
  createSessionToken,
  findAllowedAccount,
  isAuthConfigured,
  isSecureRequest,
  verifyAccountCredentials,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };

    if (!isAuthConfigured()) {
      return NextResponse.json(
        {
          status: "error",
          code: "NOT_CONFIGURED",
          message:
            "Password admin belum diatur di server. Tambahkan ADMIN_PASSWORD_PWHITETS dan ADMIN_PASSWORD_SHIVERZ96 di Vercel Environment Variables.",
        },
        { status: 503 }
      );
    }

    const username = (body.username || "").trim();
    const password = body.password || "";

    if (!username || !password) {
      return NextResponse.json(
        {
          status: "error",
          message: "Username/email dan password wajib diisi.",
        },
        { status: 400 }
      );
    }

    const allowed = findAllowedAccount(username);
    if (!allowed) {
      return NextResponse.json(
        {
          status: "error",
          message: "Email tidak termasuk dalam daftar akses admin.",
        },
        { status: 401 }
      );
    }

    const user = verifyAccountCredentials(username, password);
    if (!user) {
      return NextResponse.json(
        {
          status: "error",
          message: "Password tidak sesuai.",
        },
        { status: 401 }
      );
    }

    const token = createSessionToken(user);
    if (!token) {
      return NextResponse.json(
        {
          status: "error",
          message: "Gagal membuat sesi login.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        status: "success",
        user,
      },
      {
        headers: {
          "Set-Cookie": buildSessionCookie(token, isSecureRequest(request)),
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        message: "Permintaan login tidak valid.",
      },
      { status: 400 }
    );
  }
}
