import { describeEndpoint, endpoints } from "@/lib/api/endpoints";

/**
 * HUD resources. The values come from the engine in the browser; `demoValue` is
 * only the fallback of the M3.1 tests. Each entry names the endpoint where the
 * same value can be read once the game is played online.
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
  "Mode démo : la partie est simulée dans votre navigateur et sauvegardée sur cet appareil seulement. Connectez-vous depuis l'écran titre pour jouer en ligne.";

export const ONLINE_NOTICE =
  "Partie en ligne : chaque action est rejouée et enregistrée par le serveur de l'hôtel. Vous pouvez la reprendre sur un autre appareil.";

export const CONTROLS: { keys: string[]; action: string }[] = [
  { keys: ["Z", "Q", "S", "D"], action: "Se déplacer (ou W A S D, ou flèches)" },
  { keys: ["E"], action: "Interagir / continuer" },
  { keys: ["T"], action: "Accélérer le temps (×1, ×2, ×4)" },
  { keys: ["Échap"], action: "Pause / fermer" },
];
