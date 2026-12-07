import { NextResponse } from "next/server";
import { buildClearSessionCookie, isSecureRequest } from "@/lib/auth";

export async function POST(request: Request) {
  return NextResponse.json(
    { status: "success" },
    {
      headers: {
        "Set-Cookie": buildClearSessionCookie(isSecureRequest(request)),
      },
    }
  );
}
