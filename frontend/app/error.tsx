"use strict";

export default function Error({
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
  return (
    <div className="flex h-screen flex-col items-center justify-center p-4 text-center">
      <h2 className="text-2xl font-bold text-red-600 mb-2">
        Une erreur est survenue
      </h2>
      <p className="text-gray-600 mb-4">{error.message}</p>
      <button
        onClick={reset}
        className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Réessayer
      </button>
    </div>
  );
}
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
