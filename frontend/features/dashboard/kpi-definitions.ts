import { Gauge, Smile, Star, TrendingUp, type LucideIcon } from "lucide-react";
import { describeEndpoint, endpoints } from "@/lib/api/endpoints";

/**
 * Dashboard indicators required by milestone M3 (occupancy, revenue,
 * satisfaction, reputation). Each one names the documented field it will
 * display. No value is computed or simulated in the frontend.
 */
export interface KpiDefinition {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Documented source, e.g. "GET /api/hotel-day → occupancyRate". */
  source: string;
}

export const dashboardKpis: KpiDefinition[] = [
  {
    id: "occupancy",
    label: "Taux d'occupation",
    icon: Gauge,
    source: `${describeEndpoint(endpoints.hotelDay.get)} → occupancyRate`,
  },
  {
    id: "revenue",
    label: "Revenu du jour",
    icon: TrendingUp,
    source: `${describeEndpoint(endpoints.hotelDay.get)} → revenue`,
  },
  {
    id: "satisfaction",
    label: "Satisfaction client",
    icon: Smile,
    source: `${describeEndpoint(endpoints.scoring.get)} → guestSatisfaction`,
  },
  {
    id: "reputation",
    label: "Réputation",
    icon: Star,
    source: `${describeEndpoint(endpoints.scoring.get)} → reputationScore`,
  },
];
