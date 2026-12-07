export interface AdminAccountConfig {
  email: string;
  name: string;
  envKey: "ADMIN_PASSWORD_PWHITETS" | "ADMIN_PASSWORD_SHIVERZ96";
}

export interface AuthSessionUser {
  email: string;
  name: string;
}

export const ALLOWED_ADMIN_ACCOUNTS: readonly AdminAccountConfig[] = [
  {
    email: "pwhitets@gmail.com",
    name: "Nahel",
    envKey: "ADMIN_PASSWORD_PWHITETS",
  },
  {
    email: "shiverz96.ichida@gmail.com",
    name: "Partner",
    envKey: "ADMIN_PASSWORD_SHIVERZ96",
  },
];

export function findAllowedAccount(username: string): AdminAccountConfig | null {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return null;
  return (
    ALLOWED_ADMIN_ACCOUNTS.find((account) => account.email === normalized) || null
  );
}
