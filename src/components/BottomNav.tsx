"use client";

import React from "react";
import { Home, Wallet, HardHat, BarChart3, Plus } from "lucide-react";

export type AppSection = "home" | "finance" | "project" | "reports";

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
  { id: "home", label: "Home", icon: Home },
  { id: "finance", label: "Keuangan", icon: Wallet },
];

const RIGHT_ITEMS: NavItemConfig[] = [
  { id: "project", label: "Proyek", icon: HardHat },
  { id: "reports", label: "Laporan", icon: BarChart3 },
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
        <Icon className="w-[21px] h-[21px]" />
        <span
          className={`text-[11px] leading-none ${
            isActive ? "font-bold" : "font-semibold"
          }`}
        >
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
        <div className="max-w-lg mx-auto px-2 h-16 grid grid-cols-5 items-center relative">
          {LEFT_ITEMS.map(renderTab)}

          {/* Central Floating Quick Action Button (Deep Emerald + White Plus) */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenQuickActions}
              aria-label="Aksi Cepat"
              aria-expanded={isQuickActionOpen}
              className="force-white -mt-6 w-14 h-14 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer select-none"
              style={{
                backgroundColor: "var(--emerald-deep)",
                color: "#FFFFFF",
                border: "3px solid var(--bg-canvas)",
                boxShadow: "0 6px 16px rgba(8, 127, 91, 0.34)",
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
