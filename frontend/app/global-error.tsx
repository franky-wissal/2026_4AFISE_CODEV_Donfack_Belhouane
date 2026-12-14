"use client";

/**
 * Last-resort boundary when the root layout itself fails. It replaces the whole
 * document, so it cannot rely on the app shell, fonts or Tailwind tokens.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#100c16",
          color: "#f3ead7",
        }}
      >
        <main role="alert" style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>
            Hotel Empire est momentanément indisponible
          </h1>
          <p style={{ color: "#575d6c", marginBottom: 24 }}>
            Une erreur inattendue a interrompu l&apos;application.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              background: "#101828",
              color: "#fff",
              border: 0,
              borderRadius: 8,
              padding: "10px 18px",
              cursor: "pointer",
            }}
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}
