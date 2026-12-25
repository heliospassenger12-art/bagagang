/**
 * Papiers d'entrée par pays pour un voyageur FRANÇAIS. Relevé du 16 décembre 2026 sur
 * diplomatie.gouv.fr (fiches « Entrée / séjour ») et service-public.gouv.fr. Ne rien ajouter de mémoire :
 * un pays absent n'affiche rien. Liens de demande = sites officiels des pays seulement.
 */
import type { EntryRule } from '@/domain/entryRules';

/** Date du relevé, affichée sous les informations. */
export const ENTRY_RULES_CHECKED_ON = '2026-12-16';

/**
 * Pays que l'app connaît (stations de ski) mais dont les papiers ne sont PAS encore relevés sur le
 * site officiel. Pour eux l'écran ne dit rien des papiers : il renvoie au site du ministère.
 * Un pays sort de cette liste le jour où sa règle est relevée (jamais écrite de mémoire).
 */
export const ENTRY_RULES_PENDING: readonly string[] = ['FO', 'JE', 'LI', 'AD', 'UA', 'BY', 'RU', 'GE', 'AM', 'AZ'];

/** Site officiel des conseils aux voyageurs (ministère de l'Europe et des Affaires étrangères). */
export const ENTRY_ADVICE_SITE = 'https://www.diplomatie.gouv.fr/';

const fiche = (slug: string) =>
  `https://www.diplomatie.gouv.fr/fr/information-par-pays/${slug}/conseils-aux-voyageurs-entree-sejour`;

/** Union européenne et espace Schengen : carte d'identité ou passeport valide. */
const EUROPE: EntryRule = {
  document: 'id-or-passport',
  notes: ['Pièce en cours de validité pendant tout le séjour.'],
  source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F591',
};

const EUROPE_OUTSIDE_EU: EntryRule = {
  ...EUROPE,
  source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F35171',
};

const EU = ['BE', 'LU', 'NL', 'DE', 'AT', 'IT', 'MT', 'ES', 'PT', 'IE', 'DK', 'SE', 'FI', 'EE', 'LV', 'LT', 'PL',
  'CZ', 'SK', 'HU', 'SI', 'HR', 'BG', 'RO', 'GR', 'CY'] as const;

export const ENTRY_RULES: Readonly<Record<string, EntryRule>> = {
  ...Object.fromEntries(EU.map((code) => [code, EUROPE])),
  CH: EUROPE_OUTSIDE_EU,
  NO: EUROPE_OUTSIDE_EU,
  IS: EUROPE_OUTSIDE_EU,
  GB: {
    document: 'passport',
    notes: ['Carte d’identité refusée depuis octobre 2021.'],
    authorization: {
      name: 'ETA',
      note: 'Autorisation obligatoire, valable 2 ans (20 £). Sans elle, embarquement refusé.',
      url: 'https://www.gov.uk/eta',
    },
    source: fiche('royaume-uni'),
  },
  US: {
    document: 'passport',
    notes: ['Passeport électronique ou biométrique.'],
    authorization: {
      name: 'ESTA',
      note: 'À demander au moins 72 h avant le départ. Valable 2 ans, séjours jusqu’à 90 jours.',
      url: 'https://esta.cbp.dhs.gov/',
    },
    source: fiche('etats-unis'),
  },
  CA: {
    document: 'passport',
    notes: [],
    authorization: {
      name: 'AVE',
      note: 'Obligatoire pour arriver en avion. Valable 5 ans.',
      url: 'https://www.canada.ca/AVE',
    },
    source: fiche('canada'),
  },
  TH: {
    document: 'passport',
    notes: ['Valable au moins 6 mois.', 'Visa au-delà de 30 jours.'],
    authorization: {
      name: 'TDAC',
      note: 'Carte d’arrivée en ligne, à remplir dans les 3 jours avant l’arrivée.',
      url: 'https://tdac.immigration.go.th/',
    },
    source: fiche('thailande'),
  },
  JP: {
    document: 'passport',
    notes: ['Carte d’identité refusée.', 'Pas de visa sous 90 jours.', 'Pré-enregistrement « Visit Japan Web » conseillé.'],
    source: fiche('japon'),
  },
  AE: {
    document: 'passport',
    notes: ['Valable au moins 6 mois.', 'Pas de visa jusqu’à 90 jours.'],
    source: fiche('emirats-arabes-unis'),
  },
  MA: {
    document: 'passport',
    notes: ['Carte d’identité seule refusée.'],
    source: fiche('maroc'),
  },
  TN: {
    document: 'passport',
    notes: ['Valable au moins 3 mois.', 'Carte d’identité seule refusée.'],
    source: fiche('tunisie'),
  },
  TR: {
    document: 'id-or-passport',
    notes: ['Carte d’identité valable encore 150 jours après l’arrivée.', 'Passeport conseillé.'],
    source: fiche('turquie'),
  },
  RS: {
    document: 'id-or-passport',
    notes: ['Pièce en cours de validité.'],
    source: fiche('serbie'),
  },
  AL: {
    document: 'id-or-passport',
    notes: ['Valable 3 mois après le retour.', 'Cartes « prolongées » de 5 ans refusées.'],
    source: fiche('albanie'),
  },
  ME: {
    document: 'id-or-passport',
    notes: ['Carte d’identité : séjours de moins de 30 jours. Au-delà, passeport.'],
    source: fiche('montenegro'),
  },
  BA: {
    document: 'id-or-passport',
    notes: ['Valable pendant tout le séjour.', 'Cartes d’identité d’adulte délivrées entre 2004 et 2013 refusées.'],
    source: fiche('bosnie-herzegovine'),
  },
  MK: {
    document: 'id-or-passport',
    notes: ['Passeport valable 6 mois, ou carte en cours de validité.', 'Passeport conseillé.'],
    source: fiche('macedoine-du-nord'),
  },
  XK: {
    document: 'id-or-passport',
    notes: ['La date imprimée sur la carte fait foi (pas de prolongation).'],
    source: fiche('kosovo'),
  },
  MD: {
    document: 'id-or-passport',
    notes: ['La date imprimée sur la carte fait foi (pas de prolongation).'],
    source: fiche('moldavie'),
  },
};
