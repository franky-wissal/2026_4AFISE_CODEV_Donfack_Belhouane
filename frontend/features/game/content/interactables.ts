import { endpoints, type EndpointDefinition } from "@/lib/api/endpoints";
import { currentStep, FIRST_MISSION, type MissionProgress } from "../state/mission";
import type { InteractableId } from "./ids";

/**
 * What happens when the player presses E near each object of the hotel.
 *
 * Management features live *inside* the world: the reception ledger leads to
 * reservations, the staff board to employees, the office computer to finances.
 * Each management object lists the documented API endpoints it will use once
 * connected (M3.3) — this replaces the former dashboard "modules".
 * No hotel data is invented here.
 */
export type CharacterId = "clara" | "narrator";

export interface DialogueLine {
  speaker?: CharacterId;
  text: string;
  /** Speaker shown when it is not a fixed character (a guest). */
  name?: string;
  role?: string;
  /** Character look used for the portrait. */
  portrait?: string;
}

export type PanelVariant = "ledger" | "cork" | "terminal" | "paper";

export interface PanelContent {
  variant: PanelVariant;
  title: string;
  location: string;
  intro: string;
  /** Actions the player will be able to perform here. */
  actions: string[];
  /** Documented endpoints behind those actions (traceability). */
  endpoints: EndpointDefinition[];
  /**
   * "live": the panel shows the real game state (local engine, M3.2+).
   * Otherwise: planned milestone of the feature.
   */
  availableIn: "live" | "M3.6" | "M3.3" | "M5";
}

interface BaseInteraction {
  id: InteractableId;
  /** Shown in the prompt: "<verb> <name>". */
  verb: string;
  name: string;
}

export type Interaction =
  | (BaseInteraction & { kind: "dialogue"; lines: (progress: MissionProgress) => DialogueLine[] })
  | (BaseInteraction & { kind: "panel"; panel: PanelContent });

export const CHARACTERS: Record<CharacterId, { name: string; role: string }> = {
  clara: { name: "Clara", role: "Réceptionniste" },
  narrator: { name: "", role: "" },
};

function claraLines(progress: MissionProgress): DialogueLine[] {
  const step = currentStep(FIRST_MISSION, progress);
  if (progress.done) {
    return [
      {
        speaker: "clara",
        text: "Bravo, directrice ! Vous avez fait le tour du propriétaire en un temps record.",
      },
      {
        speaker: "clara",
        text: "Les étages des chambres ouvriront bientôt. D'ici là, l'hôtel est entre de bonnes mains.",
      },
    ];
  }
  if (!step || step.id === "meet-clara") {
    return [
      {
        speaker: "clara",
        text: "Bonjour, directrice ! Bienvenue à l'Hotel Empire. Je suis Clara, à la réception.",
      },
      {
        speaker: "clara",
        text: "C'est votre premier jour : faisons le tour des lieux ensemble.",
      },
      {
        speaker: "clara",
        text: "Commencez par le registre des réservations, juste là, sur le comptoir à ma gauche.",
      },
    ];
  }
  const hints: Record<string, string> = {
    "open-ledger": "Le registre est posé sur le comptoir, à droite de la sonnette.",
    "read-notice": "Le tableau d'affichage est accroché au mur, près des ascenseurs.",
    "check-staff":
      "Le bureau de la direction est au nord-est : passez par la porte ouverte derrière la réception.",
    "check-accounts": "L'ordinateur du bureau est sur la table de travail, sous la fenêtre.",
  };
  return [{ speaker: "clara", text: hints[step.id] ?? "Je suis là si vous avez besoin de moi." }];
}

export const INTERACTIONS: Record<InteractableId, Interaction> = {
  receptionist: {
    id: "receptionist",
    kind: "dialogue",
    verb: "Parler à",
    name: "Clara",
    lines: claraLines,
  },
  ledger: {
    id: "ledger",
    kind: "panel",
    verb: "Consulter",
    name: "le registre",
    panel: {
      variant: "ledger",
      title: "Registre des réservations",
      location: "Comptoir de la réception",
      intro:
        "Le grand registre de l'hôtel. C'est ici que vous accueillerez vos clients et suivrez leurs séjours.",
      actions: [
        "Consulter les réservations",
        "Créer une réservation",
        "Enregistrer une arrivée",
        "Enregistrer un départ",
      ],
      endpoints: [
        endpoints.reservations.list,
        endpoints.reservations.create,
        endpoints.stay.checkIn,
        endpoints.stay.checkOut,
      ],
      availableIn: "live",
    },
  },
  "notice-board": {
    id: "notice-board",
    kind: "panel",
    verb: "Lire",
    name: "le tableau d'affichage",
    panel: {
      variant: "paper",
      title: "Carnet de la propriétaire",
      location: "Tableau d'affichage du hall",
      intro:
        "Bienvenue à la nouvelle directrice ! Pour l'instant, vous tenez l'hôtel seule : quatre chambres, la réception et beaucoup d'énergie.",
      actions: [
        "Les clients arrivent seuls : accueillez-les derrière le comptoir (passage par l'abattant, à gauche).",
        "Une chambre se donne propre et libre. La clé se prend sur le tableau, derrière le comptoir.",
        "Après un départ, faites le ménage puis inspectez la chambre à sa porte. Le linge est à la lingerie.",
        "Les demandes des clients s'affichent en haut à droite : ne les laissez pas attendre.",
        "Au bureau : le planning du personnel (recrutement) et l'ordinateur (travaux, finances).",
        "Touche T : accélérer le temps. Échap : pause, carnet des règles et sauvegarde.",
      ],
      endpoints: [endpoints.hotels.get, endpoints.hotelDay.get],
      availableIn: "live",
    },
  },
  "staff-board": {
    id: "staff-board",
    kind: "panel",
    verb: "Consulter",
    name: "le planning du personnel",
    panel: {
      variant: "cork",
      title: "Planning du personnel",
      location: "Bureau de la direction",
      intro:
        "Le tableau de l'équipe : vos employés, leurs horaires, et les candidatures épinglées chaque matin. Le temps s'arrête pendant que vous le consultez.",
      actions: [
        "Voir les employés et leur poste",
        "Assigner une tâche",
        "Suivre l'avancement des tâches",
        "Surveiller la fatigue et la performance",
      ],
      endpoints: [
        endpoints.employees.list,
        endpoints.tasks.listForEmployee,
        endpoints.tasks.assign,
        endpoints.tasks.update,
      ],
      availableIn: "M3.6",
    },
  },
  "office-computer": {
    id: "office-computer",
    kind: "panel",
    verb: "Utiliser",
    name: "l'ordinateur",
    panel: {
      variant: "terminal",
      title: "Terminal de gestion",
      location: "Bureau de la direction",
      intro:
        "Comptes, catalogue de travaux, rénovations et fournitures. Le temps s'arrête pendant que vous travaillez ici.",
      actions: [
        "Consulter les transactions",
        "Suivre revenus et dépenses",
        "Lancer la clôture journalière",
        "Voir occupation, revenu, satisfaction et réputation",
      ],
      endpoints: [
        endpoints.finance.listTransactions,
        endpoints.finance.dailyClose,
        endpoints.hotelDay.get,
        endpoints.scoring.get,
      ],
      availableIn: "live",
    },
  },
  guestbook: {
    id: "guestbook",
    kind: "panel",
    verb: "Lire",
    name: "le livre d'or",
    panel: {
      variant: "ledger",
      title: "Livre d'or",
      location: "Entrée du hall",
      intro: "Les impressions de vos clients. Leurs compliments… et leurs réclamations.",
      actions: ["Lire les avis des clients", "Traiter les réclamations", "Suivre la satisfaction"],
      endpoints: [endpoints.complaints.list, endpoints.complaints.update, endpoints.guests.list],
      availableIn: "live",
    },
  },
  elevator: {
    id: "elevator",
    kind: "dialogue",
    verb: "Appeler",
    name: "l'ascenseur",
    lines: () => [
      { text: "L'ascenseur mène aux étages… qui n'existent pas encore." },
      {
        text: "Le premier étage se commande à l'ordinateur du bureau (niveau 5) : quatre chambres et deux suites.",
      },
    ],
  },
  "restaurant-door": {
    id: "restaurant-door",
    kind: "dialogue",
    verb: "Examiner",
    name: "la porte du restaurant",
    lines: () => [
      { text: "Restaurant « Le Grand Empire » — fermé pour travaux." },
      {
        text: "La salle et les cuisines se commandent à l'ordinateur du bureau (niveau 3). Une fois ouvert, entrez par cette porte.",
      },
    ],
  },
  entrance: {
    id: "entrance",
    kind: "dialogue",
    verb: "Examiner",
    name: "les portes",
    lines: () => [
      {
        text: "Les portes de l'hôtel donnent sur la rue. C'est par ici que vos clients arrivent… et repartent.",
      },
    ],
  },
};

export function interactionPrompt(id: InteractableId): string {
  // Kept for the static objects; dynamic targets use features/game/world/targets.ts.
  const interaction = INTERACTIONS[id];
  return `${interaction.verb} ${interaction.name}`;
}
