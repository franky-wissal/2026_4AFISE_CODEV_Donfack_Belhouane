import { PixelIcon } from "./PixelIcon";

/** Hotel rating, by half stars (0.5 → 5). */
export function Stars({ value, scale = 2 }: { value: number; scale?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      <span className="sr-only">{value.toLocaleString("fr-FR")} étoiles sur 5</span>
      {[1, 2, 3, 4, 5].map((i) => (
        <PixelIcon
          key={i}
          name={value >= i ? "star" : value >= i - 0.5 ? "star-half" : "star-empty"}
          scale={scale}
        />
      ))}
    </span>
  );
}
