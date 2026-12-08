"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavItemActive, navigation } from "@/config/navigation";
import { cn } from "@/lib/utils/cn";
import { BrandMark } from "./BrandMark";

export const SIDEBAR_ID = "navigation-principale";

export interface SidebarProps {
  /** Mobile drawer state; ignored on large screens where the sidebar is always visible. */
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname() ?? "/";

  return (
    <aside
      id={SIDEBAR_ID}
      aria-label="Navigation principale"
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-sidebar flex-col bg-night text-white/80 transition-transform duration-200 ease-out",
        "lg:translate-x-0",
        isOpen ? "translate-x-0" : "max-lg:invisible -translate-x-full",
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-night-line px-5">
        <BrandMark />
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-white/70 hover:bg-night-soft hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass lg:hidden"
          aria-label="Fermer le menu"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {navigation.map((group) => (
          <div key={group.id} className="mb-6 last:mb-0">
            <p
              id={`nav-${group.id}`}
              className="px-3 pb-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/40"
            >
              {group.label}
            </p>
            <ul aria-labelledby={`nav-${group.id}`} className="space-y-0.5">
              {group.items.map((item) => {
                const active = isNavItemActive(item, pathname);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass",
                        active
                          ? "bg-night-soft text-white shadow-[inset_3px_0_0_rgb(var(--color-brass))]"
                          : "hover:bg-night-soft/60 hover:text-white",
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className={cn("size-[1.125rem] shrink-0", active ? "text-brass" : "text-white/50 group-hover:text-white/80")}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.plannedIn ? (
                        <span
                          className="rounded px-1.5 py-0.5 text-[0.625rem] font-medium text-white/40 ring-1 ring-inset ring-white/15"
                          title={`Prévu en ${item.plannedIn}`}
                        >
                          <span className="sr-only">Module prévu en </span>
                          {item.plannedIn}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-night-line px-5 py-4 text-xs text-white/40">
        <p>Interface v0.1 — fondation M1</p>
        <p className="mt-0.5">Données de l&apos;hôtel : non connectées</p>
      </div>
    </aside>
  );
}
