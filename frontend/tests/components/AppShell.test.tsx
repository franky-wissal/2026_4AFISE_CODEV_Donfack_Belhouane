import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/AppShell";

const navigationState = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => navigationState.pathname,
}));

describe("AppShell", () => {
  beforeEach(() => {
    navigationState.pathname = "/";
  });

  it("renders the main navigation with every section linked", () => {
    render(<AppShell>contenu</AppShell>);
    const nav = screen.getByRole("complementary", { name: "Navigation principale" });
    const expected = [
      ["Tableau de bord", "/"],
      ["Plan de l'hôtel", "/plan"],
      ["Chambres", "/chambres"],
      ["Réservations", "/reservations"],
      ["Clients", "/clients"],
      ["Personnel", "/personnel"],
      ["Services", "/services"],
      ["Réclamations", "/reclamations"],
      ["Finances", "/finances"],
      ["Performance", "/performance"],
    ] as const;
    for (const [label, href] of expected) {
      expect(within(nav).getByRole("link", { name: new RegExp(`^${label}`) })).toHaveAttribute("href", href);
    }
  });

  it("marks the current page in the navigation and the header", () => {
    navigationState.pathname = "/chambres";
    render(<AppShell>contenu</AppShell>);
    const nav = screen.getByRole("complementary", { name: "Navigation principale" });
    expect(within(nav).getByRole("link", { name: /^Chambres/ })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: /^Tableau de bord/ })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("banner")).toHaveTextContent("Chambres");
  });

  it("opens and closes the mobile menu (button, close button, Escape)", async () => {
    const user = userEvent.setup();
    render(<AppShell>contenu</AppShell>);
    const openButton = screen.getByRole("button", { name: "Ouvrir le menu" });
    expect(openButton).toHaveAttribute("aria-expanded", "false");

    await user.click(openButton);
    expect(openButton).toHaveAttribute("aria-expanded", "true");

    const sidebar = screen.getByRole("complementary", { name: "Navigation principale" });
    await user.click(within(sidebar).getByRole("button", { name: "Fermer le menu" }));
    expect(openButton).toHaveAttribute("aria-expanded", "false");

    await user.click(openButton);
    await user.keyboard("{Escape}");
    expect(openButton).toHaveAttribute("aria-expanded", "false");
  });

  it("renders page content inside the main landmark with a skip link", () => {
    render(<AppShell>contenu de test</AppShell>);
    expect(screen.getByRole("main")).toHaveTextContent("contenu de test");
    expect(screen.getByRole("link", { name: "Aller au contenu principal" })).toHaveAttribute(
      "href",
      "#contenu-principal",
    );
  });
});
