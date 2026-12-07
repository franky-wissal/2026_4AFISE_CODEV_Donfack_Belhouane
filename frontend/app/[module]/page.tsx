import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findNavItemBySlug, moduleEndpoints, placeholderModules } from "@/config/navigation";
import { ModulePlaceholder } from "@/features/modules/components/ModulePlaceholder";

/**
 * Placeholder pages for navigation modules not built yet. When a module is
 * implemented (M3+), it gets its own static route (e.g. app/chambres/page.tsx),
 * which takes precedence over this dynamic segment, and is removed from
 * `placeholderModules`.
 */

export const dynamicParams = false;

export function generateStaticParams(): { module: string }[] {
  return placeholderModules.map((item) => ({ module: item.slug }));
}

interface ModulePageProps {
  params: { module: string };
}

export function generateMetadata({ params }: ModulePageProps): Metadata {
  const item = findNavItemBySlug(params.module);
  return { title: item?.label ?? "Module introuvable" };
}

export default function ModulePage({ params }: ModulePageProps) {
  const item = findNavItemBySlug(params.module);
  if (!item || !placeholderModules.includes(item)) notFound();
  return <ModulePlaceholder module={item} endpoints={moduleEndpoints[item.slug] ?? []} />;
}
