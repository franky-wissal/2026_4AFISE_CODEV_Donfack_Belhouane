import type { GuestProfile, Preference, RequestKind } from "./types";

/**
 * Texts and fictional data of the local simulation. Every name is invented
 * game data (mode démo), never a real customer.
 */
export const FIRST_NAMES = [
  "Alice",
  "Bruno",
  "Chloé",
  "Damien",
  "Élodie",
  "Fabien",
  "Gaëlle",
  "Hugo",
  "Inès",
  "Julien",
  "Karima",
  "Léo",
  "Manon",
  "Nathan",
  "Océane",
  "Paul",
  "Rania",
  "Samuel",
  "Tess",
  "Yanis",
];

export const LAST_NAMES = [
  "Arnaud",
  "Benali",
  "Caron",
  "Delmas",
  "Esnault",
  "Ferrand",
  "Guillot",
  "Hamon",
  "Joubert",
  "Lemaire",
  "Marchal",
  "Navarro",
  "Perrin",
  "Roussel",
  "Tellier",
  "Vasseur",
];

export const GUEST_LOOKS = ["guest-a", "guest-b", "guest-c", "guest-d", "guest-e", "guest-f"];

export const PROFILE_LABEL: Record<GuestProfile, string> = {
  business: "Voyage d'affaires",
  couple: "Couple en vacances",
  tourist: "Touriste",
  regular: "Client habitué",
  demanding: "Client exigeant",
};

export const PREFERENCE_LABEL: Record<Preference, string> = {
  calme: "Chambre calme (au fond du couloir)",
  "proche-hall": "Chambre proche du hall",
};

export const REQUEST_LABEL: Record<RequestKind, string> = {
  towels: "Serviettes propres",
  pillow: "Oreiller supplémentaire",
  water: "Bouteille d'eau",
  info: "Renseignement touristique",
  repair: "Lampe en panne",
  complaint: "Réclamation",
};

export const REQUEST_LINE: Record<RequestKind, string> = {
  towels: "Excusez-moi, il n'y a plus de serviettes propres dans la salle de bain…",
  pillow: "Pourrais-je avoir un oreiller supplémentaire, s'il vous plaît ?",
  water: "Auriez-vous une bouteille d'eau ? Elle sera ajoutée à ma note.",
  info: "J'aurais une question sur la ville…",
  repair: "La lampe de chevet ne s'allume plus. Pouvez-vous y jeter un œil ?",
  complaint: "Je ne suis pas satisfait : on entend tout le couloir depuis la chambre !",
};

/** Tourist questions: the guest's profile decides which answer helps. */
export const INFO_QUESTIONS: { question: string; answers: string[]; good: number }[] = [
  {
    question: "Où pourrais-je dîner ce soir sans trop marcher ?",
    answers: [
      "Le bistrot de la place, à deux rues d'ici.",
      "Il faut prendre la voiture jusqu'à la côte.",
      "Je ne sais pas du tout.",
    ],
    good: 0,
  },
  {
    question: "Comment rejoindre la gare demain matin ?",
    answers: [
      "À pied, c'est impossible.",
      "Le bus 4 s'arrête juste devant l'hôtel, toutes les dix minutes.",
      "Demandez à quelqu'un dans la rue.",
    ],
    good: 1,
  },
  {
    question: "Qu'y a-t-il à visiter dans le quartier ?",
    answers: [
      "Rien d'intéressant, restez à l'hôtel.",
      "Le musée ferme à midi, c'est trop tard.",
      "Le vieux port et le marché couvert, à dix minutes à pied.",
    ],
    good: 2,
  },
];

export const ARRIVAL_LINES: Record<GuestProfile, string> = {
  business: "Bonjour. Je suis attendu à un rendez-vous, j'aimerais faire vite.",
  couple: "Bonjour ! Nous venons passer quelques jours au calme.",
  tourist: "Bonjour ! Première fois dans la ville, j'ai hâte de la découvrir.",
  regular: "Bonjour ! Toujours un plaisir de revenir chez vous.",
  demanding: "Bonjour. J'espère que la chambre sera à la hauteur.",
};

export function reviewText(satisfaction: number): string {
  if (satisfaction >= 85) return "Séjour parfait, accueil chaleureux. Je reviendrai !";
  if (satisfaction >= 70) return "Très bon séjour, chambre propre et personnel attentionné.";
  if (satisfaction >= 50) return "Correct, mais quelques attentes un peu longues.";
  if (satisfaction >= 30) return "Déçu : service lent et petits soucis non réglés.";
  return "À éviter. Personne pour nous accueillir, demandes ignorées.";
}
