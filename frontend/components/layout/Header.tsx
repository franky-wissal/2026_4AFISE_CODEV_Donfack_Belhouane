"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { allNavItems, isNavItemActive } from "@/config/navigation";
import { Badge } from "@/components/ui/Badge";
import { SIDEBAR_ID } from "./Sidebar";

export interface HeaderProps {
  isSidebarOpen: boolean;
  onMenuClick: () => void;
}

export function Header({ isSidebarOpen, onMenuClick }: HeaderProps) {
  const pathname = usePathname() ?? "/";
  const current = allNavItems.find((item) => isNavItemActive(item, pathname));

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        className="-ml-1 rounded-md p-2 text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass lg:hidden"
        aria-label="Ouvrir le menu"
        aria-controls={SIDEBAR_ID}
        aria-expanded={isSidebarOpen}
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>

      <p className="min-w-0 flex-1 truncate text-sm text-ink-muted">
        <span className="hidden sm:inline">Hotel Empire</span>
        {current ? (
          <>
            <span aria-hidden="true" className="mx-2 hidden text-ink-subtle sm:inline">
              /
            </span>
            <span className="font-medium text-ink">{current.label}</span>
          </>
        ) : null}
      </p>

      <Badge tone="warning">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
        API non connectée
      </Badge>
    </header>
  );
}
