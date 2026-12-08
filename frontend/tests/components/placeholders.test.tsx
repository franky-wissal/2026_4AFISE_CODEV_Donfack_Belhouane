import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { findNavItemBySlug, moduleEndpoints, placeholderModules } from "@/config/navigation";
import { KpiPlaceholderCard } from "@/features/dashboard/components/KpiPlaceholderCard";
import { dashboardKpis } from "@/features/dashboard/kpi-definitions";
import { ModulePlaceholder } from "@/features/modules/components/ModulePlaceholder";

describe("KpiPlaceholderCard", () => {
  it("shows no value, an explicit unavailable label and the documented source", () => {
    const kpi = dashboardKpis.find((k) => k.id === "occupancy")!;
    render(<KpiPlaceholderCard kpi={kpi} />);
    expect(screen.getByRole("heading", { name: "Taux d'occupation" })).toBeInTheDocument();
    expect(screen.getByLabelText("Valeur indisponible")).toHaveTextContent("—");
    expect(screen.getByText("Donnée non disponible")).toBeInTheDocument();
    expect(screen.getByText(/GET \/api\/hotel-day → occupancyRate/)).toBeInTheDocument();
  });

  it("covers the four dashboards required by M3 without any numeric value", () => {
    expect(dashboardKpis.map((k) => k.id)).toEqual(["occupancy", "revenue", "satisfaction", "reputation"]);
    for (const kpi of dashboardKpis) {
      const { container, unmount } = render(<KpiPlaceholderCard kpi={kpi} />);
      expect(container.textContent?.replace(kpi.source, "")).not.toMatch(/\d/);
      unmount();
    }
  });
});

describe("ModulePlaceholder", () => {
  it("presents the module as planned, lists its endpoints and links back to the dashboard", () => {
    const item = findNavItemBySlug("reservations")!;
    render(<ModulePlaceholder module={item} endpoints={moduleEndpoints.reservations ?? []} />);
    expect(screen.getByRole("heading", { level: 1, name: "Réservations" })).toBeInTheDocument();
    expect(screen.getByText("Module prévu — jalon M3")).toBeInTheDocument();
    expect(screen.getByText("POST /api/check-in")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Retour au tableau de bord/ })).toHaveAttribute("href", "/");
  });

  it("has a documented endpoint list for every placeholder module", () => {
    for (const item of placeholderModules) {
      expect(moduleEndpoints[item.slug]?.length ?? 0).toBeGreaterThan(0);
    }
  });
});
