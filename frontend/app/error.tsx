"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="py-12">
      <ErrorState
        title="Une erreur est survenue"
        message="Cette page n'a pas pu s'afficher. Vous pouvez réessayer ou revenir au tableau de bord."
        reference={error.digest}
        actions={
          <>
            <Button onClick={reset}>
              <RotateCcw aria-hidden="true" className="size-4" />
              Réessayer
            </Button>
            <ButtonLink href="/" variant="secondary">
              Tableau de bord
            </ButtonLink>
          </>
        }
      />
    </div>
  );
}
