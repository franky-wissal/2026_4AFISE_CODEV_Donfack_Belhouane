import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brass-soft">
        <Compass aria-hidden="true" className="size-6 text-brass-strong" />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-brass-strong">Erreur 404</p>
      <h1 className="mt-2 font-display text-3xl text-ink">Page introuvable</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Cette page n&apos;existe pas ou a été déplacée.
      </p>
      <ButtonLink href="/" className="mt-6">
        Retour au tableau de bord
      </ButtonLink>
    </div>
  );
}
