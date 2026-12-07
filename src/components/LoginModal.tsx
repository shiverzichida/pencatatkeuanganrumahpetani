"use client";

import React, { useEffect, useState } from "react";
import { Eye, EyeOff, Lock, ShieldCheck, UserCheck, X } from "lucide-react";
import { ALLOWED_ADMIN_ACCOUNTS, AuthSessionUser } from "@/lib/authAccounts";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  promptReason?: string | null;
  authConfigured: boolean;
  onLoginSuccess: (user: AuthSessionUser) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  promptReason,
  authConfigured,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState<string>(ALLOWED_ADMIN_ACCOUNTS[0].email);
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleClose = () => {
    setErrorMsg("");
    setPassword("");
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setErrorMsg("");
        setPassword("");
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });
      const json = (await res.json()) as {
        status?: string;
        user?: AuthSessionUser;
        message?: string;
      };
      if (!res.ok || json.status !== "success" || !json.user) {
        setErrorMsg(json.message || "Login gagal. Periksa email & password.");
        return;
      }
      setPassword("");
      setErrorMsg("");
      onLoginSuccess(json.user);
      onClose();
    } catch {
      setErrorMsg("Gagal menghubungi server login.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={handleClose}
    >
      <div
        className="dash-card rounded-t-3xl sm:rounded-2xl max-w-md w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-4 flex items-center justify-between border-b"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--mint-soft)",
                color: "var(--mint-text)",
              }}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="login-modal-title"
                className="font-bold text-sm sm:text-base"
                style={{ color: "var(--text-primary)" }}
              >
                Login Admin
              </h3>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Akses penuh edit, hapus, uang masuk &amp; pengaturan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup modal login"
            className="p-2 rounded-xl cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {promptReason && (
            <div
              className="rounded-xl p-3 text-xs font-medium border"
              style={{
                backgroundColor: "var(--amber-soft)",
                borderColor: "var(--amber-border)",
                color: "var(--amber-text)",
              }}
            >
              {promptReason}
            </div>
          )}

          {!authConfigured && (
            <div
              className="rounded-xl p-3 text-xs leading-relaxed border"
              style={{
                backgroundColor: "var(--danger-soft)",
                borderColor: "var(--danger-border)",
                color: "var(--danger-text)",
              }}
            >
              Password admin belum diatur di server. Tambahkan variabel{" "}
              <code className="font-mono font-semibold">ADMIN_PASSWORD_PWHITETS</code>{" "}
              dan{" "}
              <code className="font-mono font-semibold">ADMIN_PASSWORD_SHIVERZ96</code>{" "}
              di Vercel Environment Variables lalu redeploy.
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl p-3 text-xs font-semibold border"
              style={{
                backgroundColor: "var(--danger-soft)",
                borderColor: "var(--danger-border)",
                color: "var(--danger-text)",
              }}
            >
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="login-username"
              className="block text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Pilih / Masukkan Username (Email)
            </label>
            <div className="grid grid-cols-2 gap-1.5 pb-1">
              {ALLOWED_ADMIN_ACCOUNTS.map((acc) => {
                const selected = username.trim().toLowerCase() === acc.email;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => setUsername(acc.email)}
                    className="rounded-xl px-2.5 py-2 text-left border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: selected
                        ? "var(--emerald-soft)"
                        : "var(--bg-subtle)",
                      borderColor: selected
                        ? "var(--emerald-deep)"
                        : "var(--border-subtle)",
                    }}
                  >
                    <p
                      className="text-xs font-bold flex items-center gap-1 truncate"
                      style={{
                        color: selected
                          ? "var(--emerald-text)"
                          : "var(--text-primary)",
                      }}
                    >
                      <UserCheck className="w-3 h-3 shrink-0" />
                      {acc.name}
                    </p>
                    <p
                      className="text-[10px] truncate mt-0.5"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {acc.email}
                    </p>
                  </button>
                );
              })}
            </div>
            <input
              id="login-username"
              type="email"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="nama@gmail.com"
              className="w-full rounded-xl px-3.5 py-2.5 text-sm glass-input focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Password Admin
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password admin..."
                className="w-full rounded-xl pl-9 pr-10 py-2.5 text-sm glass-input focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
            Tanpa login, pengguna masih dapat melihat dashboard &amp; menambah pengeluaran baru ke
            Google Sheets.
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl px-4 py-2.5 text-xs font-semibold border cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--text-secondary)",
              }}
            >
              Lanjut Mode Tamu
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="force-white rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: "var(--emerald-deep)",
                color: "#FFFFFF",
              }}
            >
              {isSubmitting ? "Memeriksa..." : "Masuk Admin"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
