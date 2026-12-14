"use client";

import dynamic from "next/dynamic";

/** Client-only entry point for anything Phaser: never rendered on the server. */
export const GameViewport = dynamic(() => import("./GameCanvas"), { ssr: false });
