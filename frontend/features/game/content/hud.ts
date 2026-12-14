import { describeEndpoint, endpoints } from "@/lib/api/endpoints";

/**
 * HUD resources. Since M3.2 the values come from the local game engine ("mode
 * démo", decision D-G1); `demoValue` is only the fallback of the M3.1 tests.
 * Each entry names the documented backend source that will replace the local
 * engine in M4.
 */
export interface HudResource {
  id: "funds" | "reputation" | "level";
  label: string;
  demoValue: number;
  source: string;
}

export const HUD_RESOURCES: Record<HudResource["id"], HudResource> = {
  funds: {
    id: "funds",
    label: "Trésorerie",
    demoValue: 2_500_000,
    source: `${describeEndpoint(endpoints.hotelDay.get)} → revenue`,
  },
  reputation: {
    id: "reputation",
    label: "Réputation",
    demoValue: 3,
    source: `${describeEndpoint(endpoints.scoring.get)} → reputationScore`,
  },
  level: {
    id: "level",
    label: "Niveau",
    demoValue: 1,
    source: `${describeEndpoint(endpoints.scoring.get)} → level`,
  },
};

export const DEMO_NOTICE =
  "Mode démo : la partie est simulée dans votre navigateur (moteur de jeu local, valeurs provisoires) et sauvegardée sur cet appareil. La connexion au serveur de l'hôtel arrivera au jalon M4.";

export const CONTROLS: { keys: string[]; action: string }[] = [
  { keys: ["Z", "Q", "S", "D"], action: "Se déplacer (ou W A S D, ou flèches)" },
  { keys: ["E"], action: "Interagir / continuer" },
  { keys: ["T"], action: "Accélérer le temps (×1, ×2, ×4)" },
  { keys: ["Échap"], action: "Pause / fermer" },
];
