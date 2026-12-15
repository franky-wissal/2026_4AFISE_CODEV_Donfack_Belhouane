"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CONTROLS } from "../../content/hud";
import type { GameSettings } from "../../state/gameStore";
import { useGameState, useGameStore } from "../../state/GameStoreContext";
import { KeyCap } from "./KeyCap";
import { RulesNotebook } from "./ManagementPanels";

type View = "main" | "controls" | "settings" | "rules";

const SETTINGS: { key: keyof GameSettings; label: string }[] = [
  { key: "showControls", label: "Afficher l'aide des commandes" },
  { key: "showQuestMarkers", label: "Afficher les marqueurs de mission" },
  { key: "lighting", label: "Effets de lumière" },
  { key: "sound", label: "Effets sonores" },
  { key: "reducedMotion", label: "Réduire les animations" },
];

/** Moves focus between the menu's buttons with the arrow keys. */
function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button"));
  if (buttons.length === 0) return;
  event.preventDefault();
  const index = buttons.indexOf(document.activeElement as HTMLElement);
  const delta = event.key === "ArrowDown" ? 1 : -1;
  buttons[(index + delta + buttons.length) % buttons.length]?.focus();
}

export function PauseMenu() {
  const store = useGameStore();
  const settings = useGameState((s) => s.settings);
  const lastSavedAt = useGameState((s) => s.lastSavedAt);
  const [view, setView] = useState<View>("main");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    menuRef.current?.querySelector<HTMLElement>("button")?.focus();
  }, [view]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="gui-scrim animate-gui-fade" aria-hidden="true" />
      <div
        ref={menuRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        onKeyDown={onMenuKeyDown}
        className={`gui-frame animate-gui-pop relative w-full px-6 py-5 ${view === "rules" ? "max-w-2xl" : "max-w-sm"}`}
      >
        <h2 id="pause-title" className="gui-title-text text-center text-xl">
          {view === "main"
            ? "PAUSE"
            : view === "controls"
              ? "COMMANDES"
              : view === "rules"
                ? "CARNET DES RÈGLES"
                : "PARAMÈTRES"}
        </h2>

        {view === "main" ? (
          <div className="mt-5 space-y-3">
            <button type="button" className="gui-button" onClick={() => store.actions.resume()}>
              Reprendre
            </button>
            <button type="button" className="gui-button" onClick={() => store.actions.saveNow()}>
              Sauvegarder
            </button>
            <button type="button" className="gui-button" onClick={() => setView("controls")}>
              Commandes
            </button>
            <button type="button" className="gui-button" onClick={() => setView("rules")}>
              Carnet des règles
            </button>
            <button type="button" className="gui-button" onClick={() => setView("settings")}>
              Paramètres
            </button>
            <button
              type="button"
              className="gui-button"
              onClick={() => store.actions.returnToTitle()}
            >
              Sauvegarder et quitter
            </button>
          </div>
        ) : null}

        {view === "controls" ? (
          <div className="mt-5 space-y-3">
            <ul className="space-y-2 text-lg">
              {CONTROLS.map((c) => (
                <li key={c.action} className="flex items-center gap-3">
                  <span className="flex gap-1">
                    {c.keys.map((k) => (
                      <KeyCap key={k}>{k}</KeyCap>
                    ))}
                  </span>
                  {c.action}
                </li>
              ))}
            </ul>
            <button type="button" className="gui-button" onClick={() => setView("main")}>
              Retour
            </button>
          </div>
        ) : null}

        {view === "rules" ? (
          <div className="mt-4 space-y-3">
            <div className="gui-paper max-h-[55vh] overflow-y-auto p-4 text-sepia">
              <RulesNotebook compact />
            </div>
            <button type="button" className="gui-button" onClick={() => setView("main")}>
              Retour
            </button>
          </div>
        ) : null}

        {view === "settings" ? (
          <div className="mt-5 space-y-3">
            {SETTINGS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={settings[key]}
                className="gui-button justify-between"
                onClick={() => store.actions.updateSettings({ [key]: !settings[key] })}
              >
                <span className="flex-1">{label}</span>
                <span className="font-title text-[9px]">{settings[key] ? "OUI" : "NON"}</span>
              </button>
            ))}
            <button type="button" className="gui-button" onClick={toggleFullscreen}>
              Plein écran
            </button>
            <button type="button" className="gui-button" onClick={() => setView("main")}>
              Retour
            </button>
          </div>
        ) : null}

        {lastSavedAt ? (
          <p className="mt-3 text-center text-sm text-cream/60">
            Dernière sauvegarde :{" "}
            {new Date(lastSavedAt).toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        ) : null}
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-cream/60">
          <KeyCap>Échap</KeyCap> reprendre la partie
        </p>
      </div>
    </div>
  );
}
