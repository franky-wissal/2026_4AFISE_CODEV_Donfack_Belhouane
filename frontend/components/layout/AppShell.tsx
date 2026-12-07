"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useDisclosure } from "@/hooks/useDisclosure";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const sidebar = useDisclosure(false);
  const pathname = usePathname();
  const { close } = sidebar;

  // Close the mobile drawer after navigating.
  useEffect(() => {
    close();
  }, [pathname, close]);

  useEscapeKey(close, sidebar.isOpen);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#contenu-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:shadow-card"
      >
        Aller au contenu principal
      </a>

      <Sidebar isOpen={sidebar.isOpen} onClose={close} />

      {sidebar.isOpen ? (
        <button
          type="button"
          aria-label="Fermer le menu"
          tabIndex={-1}
          onClick={close}
          className="fixed inset-0 z-30 bg-night/50 backdrop-blur-[1px] lg:hidden"
        />
      ) : null}

      <div className="flex min-h-screen flex-col lg:pl-sidebar">
        <Header isSidebarOpen={sidebar.isOpen} onMenuClick={sidebar.open} />
        <main id="contenu-principal" tabIndex={-1} className="flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
