"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui/Spinner";

/** Client-only entry point for anything Phaser: never rendered on the server. */
export const GamePreview = dynamic(() => import("./GameCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-night">
      <Spinner label="Chargement du moteur 2D…" className="text-white/70" />
    </div>
  ),
});
