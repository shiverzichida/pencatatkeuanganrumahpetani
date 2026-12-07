import crypto from "crypto";
import {
  ALLOWED_ADMIN_ACCOUNTS,
  AdminAccountConfig,
  AuthSessionUser,
  findAllowedAccount,
} from "@/lib/authAccounts";

export { ALLOWED_ADMIN_ACCOUNTS, findAllowedAccount };
export type { AdminAccountConfig, AuthSessionUser };

export const SESSION_COOKIE_NAME = "db_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function getExpectedPasswordForAccount(account: AdminAccountConfig): string {
  const perAccount = (process.env[account.envKey] || "").trim();
  if (perAccount) return perAccount;
  return (process.env.ADMIN_PASSWORD || "").trim();
}

export function isAuthConfigured(): boolean {
  return ALLOWED_ADMIN_ACCOUNTS.some(
    (account) => getExpectedPasswordForAccount(account).length > 0
  );
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function verifyAccountCredentials(
  username: string,
  password: string
): AuthSessionUser | null {
  const account = findAllowedAccount(username);
  if (!account) return null;
  const expected = getExpectedPasswordForAccount(account);
  if (!expected || !password) return null;

  const expectedDigest = sha256Buffer(expected);
  const providedDigest = sha256Buffer(password);
  if (!crypto.timingSafeEqual(expectedDigest, providedDigest)) {
    return null;
  }

  return {
    email: account.email,
    name: account.name,
  };
}

function getSigningSecret(): string | null {
  const explicit = (process.env.AUTH_SECRET || "").trim();
  if (explicit) return explicit;

  const fallbackParts = [
    process.env.ADMIN_PASSWORD_PWHITETS || "",
    process.env.ADMIN_PASSWORD_SHIVERZ96 || "",
    process.env.ADMIN_PASSWORD || "",
  ]
    .map((part) => part.trim())
    .filter(Boolean);

  if (fallbackParts.length === 0) return null;
  return crypto
    .createHash("sha256")
    .update(`dana-bangun-session:${fallbackParts.join("|")}`, "utf8")
    .digest("hex");
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function createSessionToken(user: AuthSessionUser): string | null {
  const secret = getSigningSecret();
  if (!secret) return null;

  const payload = base64UrlEncode(
    JSON.stringify({
      email: user.email,
      name: user.name,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    })
  );
  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): AuthSessionUser | null {
  if (!token) return null;
  const secret = getSigningSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("base64url");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as {
      email?: string;
      name?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;

    const account = findAllowedAccount(parsed.email);
    if (!account) return null;

    return {
      email: account.email,
      name: account.name,
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(
  cookieHeader: string | null,
  cookieName: string
): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const rawPair of pairs) {
    const idx = rawPair.indexOf("=");
    if (idx === -1) continue;
    const key = rawPair.slice(0, idx).trim();
    if (key === cookieName) {
      return decodeURIComponent(rawPair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function getSessionUserFromRequest(request: Request): AuthSessionUser | null {
  const cookieHeader = request.headers.get("cookie");
  const token = parseCookieHeader(cookieHeader, SESSION_COOKIE_NAME);
  return verifySessionToken(token);
}

export function isSecureRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim().toLowerCase() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function buildSessionCookie(token: string, isSecure = false): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function buildClearSessionCookie(isSecure = false): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isSecure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}
