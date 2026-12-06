"use client";

import React from "react";
import { LayoutDashboard, ReceiptText, Tag, User, Plus } from "lucide-react";

export type AppSection = "dashboard" | "transactions" | "price-research" | "account";

interface BottomNavProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  onOpenQuickActions: () => void;
  isQuickActionOpen: boolean;
}

interface NavItemConfig {
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const LEFT_ITEMS: NavItemConfig[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "transactions", label: "Transaksi", icon: ReceiptText },
];

const RIGHT_ITEMS: NavItemConfig[] = [
  { id: "price-research", label: "Riset Harga", icon: Tag },
  { id: "account", label: "Akun", icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeSection,
  onSelectSection,
  onOpenQuickActions,
  isQuickActionOpen,
}) => {
  const renderTab = (item: NavItemConfig) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectSection(item.id)}
        aria-current={isActive ? "page" : undefined}
        className="relative flex flex-col items-center justify-center gap-1 min-h-[54px] flex-1 py-1.5 transition-colors cursor-pointer select-none"
        style={{
          color: isActive ? "var(--emerald-deep)" : "var(--nav-inactive)",
        }}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full"
            style={{ backgroundColor: "var(--emerald-deep)" }}
          />
        )}
        <Icon className="w-[20px] h-[20px]" />
        <span className="text-[10.5px] sm:text-[11px] font-semibold leading-none tracking-[0.005em] whitespace-nowrap">
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 left-0 right-0 z-40 md:bottom-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-full md:max-w-lg"
    >
      <div className="dash-bottom-nav md:dash-bottom-nav-pill md:rounded-2xl md:border-t md:pb-0">
        <div className="max-w-lg mx-auto px-1.5 h-16 grid grid-cols-5 items-center relative">
          {LEFT_ITEMS.map(renderTab)}

          {/* Central Floating Quick Action Button (Deep Emerald + White Plus) */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenQuickActions}
              aria-label="Tambah Transaksi"
              aria-expanded={isQuickActionOpen}
              className="force-white -mt-6 w-14 h-14 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer select-none"
              style={{
                backgroundColor: "var(--emerald-deep)",
                color: "#FFFFFF",
                border: "3px solid var(--bg-canvas)",
                boxShadow: "0 6px 18px rgba(35, 114, 39, 0.36)",
              }}
            >
              <Plus
                className={`w-6 h-6 transition-transform duration-200 ${
                  isQuickActionOpen ? "rotate-45" : ""
                }`}
              />
            </button>
          </div>

          {RIGHT_ITEMS.map(renderTab)}
        </div>
      </div>
    </nav>
  );
};
