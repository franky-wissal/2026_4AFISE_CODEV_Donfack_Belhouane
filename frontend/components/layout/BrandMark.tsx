import Link from "next/link";

/** HOTEL EMPIRE wordmark with a small pixel-style emblem. */
export function BrandMark() {
  return (
    <Link
      href="/"
      className="group flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass"
      aria-label="Hotel Empire — retour au tableau de bord"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-9 shrink-0 [image-rendering:pixelated]"
        shapeRendering="crispEdges"
      >
        <rect width="16" height="16" rx="3" className="fill-brass" />
        <path className="fill-night" d="M4 4h2v8H4zM10 4h2v8h-2zM6 7h4v2H6z" />
        <path className="fill-brass-soft" d="M7 2h2v1H7z" />
      </svg>
      <span className="leading-tight">
        <span className="block font-display text-lg tracking-wide text-white">Hotel Empire</span>
        <span className="block text-[0.6875rem] uppercase tracking-[0.18em] text-brass">
          Smart Hospitality
        </span>
      </span>
    </Link>
  );
}
