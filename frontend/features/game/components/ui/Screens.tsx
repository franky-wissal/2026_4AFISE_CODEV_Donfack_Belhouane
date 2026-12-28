"use client";

import { useEffect } from "react";
import { useGameState, useGameStore } from "../../state/GameStoreContext";
import { AccountForm } from "./AccountForm";
import { KeyCap } from "./KeyCap";
import { PixelIcon } from "./PixelIcon";

/** Shown while the art is being generated and the hotel built. */
export function LoadingScreen() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-void">
      <PixelIcon name="crest" scale={6} className="animate-gui-float" />
      <p className="gui-title-text text-lg">HOTEL EMPIRE</p>
      <div
        role="progressbar"
        aria-label="Préparation de l'hôtel"
        className="h-4 w-64 overflow-hidden bg-ink shadow-[0_0_0_2px_#94702f]"
      >
        <div className="h-full w-1/3 animate-[gui-load_1.1s_steps(8)_infinite] bg-gold" />
      </div>
      <p className="text-lg text-cream/70">Préparation de l&apos;hôtel…</p>
      <style>{`@keyframes gui-load { from { transform: translateX(-100%); } to { transform: translateX(300%); } }`}</style>
    </div>
  );
}

/** Title screen over the live hotel (the camera slowly tours the lobby behind it). */
export function TitleScreen() {
  const store = useGameStore();
  const resumed = useGameState((s) => s.hasSave);
  const busy = useGameState((s) => s.busy);
  const online = useGameState((s) => s.account !== null);
  return (
    <div className="animate-gui-fade absolute inset-0 flex flex-col items-center justify-between bg-gradient-to-b from-void/90 via-void/30 to-void/90 px-6 py-[8vh]">
      <div className="flex flex-col items-center text-center">
        <PixelIcon name="crest" scale={5} className="animate-gui-float" />
        <h2 className="gui-title-text mt-6 text-4xl leading-tight sm:text-6xl">HOTEL EMPIRE</h2>
        <p className="mt-4 text-2xl tracking-[0.3em] text-cream/85">SMART HOSPITALITY MANAGER</p>
      </div>

      <div className="flex flex-col items-center gap-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => (resumed ? store.actions.continueGame() : store.actions.start())}
          className="gui-frame px-10 py-3 font-title text-sm text-gold-light outline-none transition-transform hover:scale-105 focus-visible:scale-105"
        >
          {busy ? "CONNEXION…" : resumed ? "CONTINUER" : "JOUER"}
        </button>
        {resumed ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => store.actions.newGame()}
            className="gui-frame-thin px-6 py-1.5 font-title text-[10px] text-cream outline-none transition-transform hover:scale-105 focus-visible:scale-105"
          >
            NOUVELLE PARTIE
          </button>
        ) : null}
        <p className="animate-gui-blink flex items-center gap-2 text-xl text-cream">
          Appuyez sur <KeyCap>Entrée</KeyCap> pour {resumed ? "reprendre" : "commencer"}
        </p>
        <AccountForm />
      </div>

      <p className="text-center text-sm text-cream/55">
        Jeu sérieux de gestion hôtelière ·{" "}
        {online ? "Partie en ligne" : "Mode démo (partie locale)"}
      </p>
    </div>
  );
}

/** Objective / mission notifications. */
export function Toasts() {
  const store = useGameStore();
  const toasts = useGameState((s) => s.toasts);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-6 flex flex-col items-center gap-3">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          tone={toast.tone}
          title={toast.title}
          text={toast.text}
          onDone={() => store.actions.dismissToast(toast.id)}
        />
      ))}
    </div>
  );
}

const TOAST_MS = 4500;

function ToastItem({
  tone,
  title,
  text,
  onDone,
}: {
  tone: "objective" | "mission" | "info" | "alert";
  title: string;
  text: string;
  onDone: () => void;
}) {
  // A timer, not `animationend`: with reduced motion the animation lasts 0.01 ms
  // and the toast would vanish before it could be read.
  useEffect(() => {
    const timer = window.setTimeout(onDone, TOAST_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per toast
  }, []);
  return (
    <div
      role="status"
      className={`${tone === "mission" ? "gui-frame px-6 py-4" : "gui-frame-thin px-4 py-2"} animate-[gui-toast_4.5s_ease-in-out_both] text-center`}
    >
      <p
        className={`font-title ${tone === "mission" ? "text-sm text-gold-light" : tone === "alert" ? "text-[10px] text-[#ff8a7a]" : "text-[10px] text-gold"}`}
      >
        {title}
      </p>
      <p className={tone === "mission" ? "mt-2 max-w-md text-xl" : "mt-1 text-lg"}>{text}</p>
      <style>{`@keyframes gui-toast { 0% { opacity: 0; transform: translateY(-12px); } 8%, 85% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-8px); } }`}</style>
    </div>
  );
}
