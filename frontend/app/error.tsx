"use client";

import { useEffect } from "react";

export default function GameError({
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
    <main className="fixed inset-0 grid place-items-center bg-void p-6">
      <section role="alert" className="gui-frame max-w-md px-6 py-5 text-center">
        <h1 className="gui-title-text text-base">OUPS !</h1>
        <p className="mt-4 text-xl">Le jeu a rencontré une erreur inattendue.</p>
        {error.digest ? (
          <p className="mt-2 text-sm text-cream/60">Référence : {error.digest}</p>
        ) : null}
        <button type="button" onClick={reset} className="gui-button mt-5 justify-center">
          Relancer le jeu
        </button>
      </section>
    </main>
  );
}
