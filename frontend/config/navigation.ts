import {
  BedDouble,
  BriefcaseBusiness,
  CalendarCheck,
  ConciergeBell,
  LayoutDashboard,
  Map,
  MessageSquareWarning,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import { endpoints, type EndpointDefinition } from "@/lib/api/endpoints";
import type { NavGroup, NavItem } from "@/types/navigation";

/**
 * Main navigation. Sections follow the areas and features listed in the official
 * milestones (M3: hotel map, dashboards, management UI; M5: gamification).
 * Every entry routes to a real page; unbuilt modules show a placeholder page.
 */
export const navigation: NavGroup[] = [
  {
    id: "pilotage",
    label: "Pilotage",
    items: [
      {
        slug: "",
        href: "/",
        label: "Tableau de bord",
        icon: LayoutDashboard,
        description: "Vue d'ensemble de l'activité de l'hôtel.",
      },
      {
        slug: "plan",
        href: "/plan",
        label: "Plan de l'hôtel",
        icon: Map,
        description:
          "Vue 2D de l'hôtel : réception, chambres, restaurant, entretien, maintenance et espace du personnel.",
        plannedIn: "M3",
      },
    ],
  },
  {
    id: "operations",
    label: "Opérations",
    items: [
      {
        slug: "chambres",
        href: "/chambres",
        label: "Chambres",
        icon: BedDouble,
        description: "État, propreté et disponibilité des chambres.",
        plannedIn: "M3",
      },
      {
        slug: "reservations",
        href: "/reservations",
        label: "Réservations",
        icon: CalendarCheck,
        description: "Réservations, arrivées et départs des clients.",
        plannedIn: "M3",
      },
      {
        slug: "clients",
        href: "/clients",
        label: "Clients",
        icon: Users,
        description: "Fiches clients, fidélité et satisfaction.",
        plannedIn: "M3",
      },
      {
        slug: "personnel",
        href: "/personnel",
        label: "Personnel",
        icon: BriefcaseBusiness,
        description: "Équipes, tâches assignées, fatigue et performance.",
        plannedIn: "M3",
      },
      {
        slug: "services",
        href: "/services",
        label: "Services",
        icon: ConciergeBell,
        description: "Restaurant, bar, spa, blanchisserie et autres services.",
        plannedIn: "M3",
      },
      {
        slug: "reclamations",
        href: "/reclamations",
        label: "Réclamations",
        icon: MessageSquareWarning,
        description: "Suivi et résolution des réclamations clients.",
        plannedIn: "M3",
      },
    ],
  },
  {
    id: "gestion",
    label: "Gestion",
    items: [
      {
        slug: "finances",
        href: "/finances",
        label: "Finances",
        icon: Wallet,
        description: "Transactions, revenus, dépenses et clôture journalière.",
        plannedIn: "M3",
      },
      {
        slug: "performance",
        href: "/performance",
        label: "Performance",
        icon: Trophy,
        description: "Score, niveau, réputation et objectifs quotidiens.",
        plannedIn: "M5",
      },
    ],
  },
];

export const allNavItems: NavItem[] = navigation.flatMap((group) => group.items);

/** Modules rendered by the generic placeholder route app/[module]/page.tsx. */
export const placeholderModules: NavItem[] = allNavItems.filter(
  (item) => item.slug !== "" && item.slug !== "plan",
);

export function findNavItemBySlug(slug: string): NavItem | undefined {
  return allNavItems.find((item) => item.slug === slug);
}

/** True when `pathname` belongs to the nav entry (exact for "/", prefix otherwise). */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.href === "/") return pathname === "/";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Documented endpoints each module will consume (traceability only). */
export const moduleEndpoints: Record<string, EndpointDefinition[]> = {
  plan: [endpoints.rooms.list, endpoints.employees.list, endpoints.hotelDay.get],
  chambres: [endpoints.rooms.list, endpoints.rooms.get, endpoints.rooms.update],
  reservations: [
    endpoints.reservations.list,
    endpoints.reservations.create,
    endpoints.stay.checkIn,
    endpoints.stay.checkOut,
  ],
  clients: [endpoints.guests.list, endpoints.guests.get, endpoints.guests.create],
  personnel: [
    endpoints.employees.list,
    endpoints.tasks.listForEmployee,
    endpoints.tasks.assign,
    endpoints.tasks.update,
  ],
  services: [endpoints.services.list, endpoints.services.create],
  reclamations: [endpoints.complaints.list, endpoints.complaints.update],
  finances: [
    endpoints.finance.listTransactions,
    endpoints.finance.dailyClose,
    endpoints.hotelDay.get,
  ],
  performance: [endpoints.scoring.get, endpoints.gameSession.get],
};
