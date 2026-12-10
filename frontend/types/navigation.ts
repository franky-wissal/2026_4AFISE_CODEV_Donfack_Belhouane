import type { LucideIcon } from "lucide-react";

/** Official milestone in which a module is planned (see milestones/README.md). */
export type PlannedMilestone = "M3" | "M4" | "M5";

export interface NavItem {
  /** URL segment, also used as the dynamic route parameter for module pages. */
  slug: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** One-sentence description shown on the module placeholder page. */
  description: string;
  /** Milestone delivering the real feature; undefined for implemented pages. */
  plannedIn?: PlannedMilestone;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}
