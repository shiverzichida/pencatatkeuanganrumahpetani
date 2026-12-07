import { NextResponse } from "next/server";
import {
  ALLOWED_ADMIN_ACCOUNTS,
  getSessionUserFromRequest,
  isAuthConfigured,
} from "@/lib/auth";

export async function GET(request: Request) {
  const user = getSessionUserFromRequest(request);
  return NextResponse.json({
    authenticated: Boolean(user),
    user,
    authConfigured: isAuthConfigured(),
    allowedEmails: ALLOWED_ADMIN_ACCOUNTS.map((acc) => ({
      email: acc.email,
      name: acc.name,
    })),
  });
}
