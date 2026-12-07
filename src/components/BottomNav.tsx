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

export const NAV_ITEMS: NavItemConfig[] = [...LEFT_ITEMS, ...RIGHT_ITEMS];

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
        className="relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] px-1 py-1.5 rounded-[22px] transition-all cursor-pointer select-none"
        style={{
          backgroundColor: isActive ? "var(--nav-active-bg)" : "transparent",
          color: isActive ? "var(--nav-active-fg)" : "var(--nav-inactive)",
        }}
      >
        <Icon className="w-[18px] h-[18px] shrink-0" />
        <span className="text-[10px] sm:text-[11px] font-semibold leading-none tracking-[0.005em] whitespace-nowrap">
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Navigasi Utama"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2.5 pb-2.5 sm:pb-4 pointer-events-none"
      style={{
        paddingBottom: "max(0.65rem, env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="dash-bottom-nav-dock pointer-events-auto max-w-lg mx-auto rounded-full px-1.5 py-1.5">
        <div className="grid grid-cols-5 items-center gap-0.5 relative">
          {LEFT_ITEMS.map(renderTab)}

          {/* Central Floating Colorful Quick Action Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenQuickActions}
              aria-label="Tambah Transaksi"
              aria-expanded={isQuickActionOpen}
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer select-none"
              style={{
                backgroundColor: "var(--fab-bg)",
                color: "var(--fab-fg)",
                boxShadow: "0 6px 16px var(--fab-shadow)",
              }}
            >
              <Plus
                className={`w-6 h-6 transition-transform duration-200 ${
                  isQuickActionOpen ? "rotate-45" : ""
                }`}
                strokeWidth={2.6}
              />
            </button>
          </div>

          {RIGHT_ITEMS.map(renderTab)}
        </div>
      </div>
    </nav>
  );
};
