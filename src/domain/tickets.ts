/** Billets : lecture des cartes d'embarquement et aides à la saisie. */
import { addDays, toISODate } from './dates';
import type { ISODate, PlanEventType, Ticket, TicketType } from './types';

/**
 * Deux familles de billets, d'après le type DÉJÀ enregistré (rien d'ajouté à la base) : le transport se range
 * dans « Billets et papiers » ; concert, musée, hôtel et « autre » rejoignent le Programme.
 */
export const TRANSPORT_TICKET_TYPES: readonly TicketType[] = ['flight', 'train', 'bus', 'boat'];
export const OUTING_TICKET_TYPES: readonly TicketType[] = ['concert', 'hotel', 'other'];

export function isTransportTicket(ticket: Pick<Ticket, 'type'>): boolean {
  return TRANSPORT_TICKET_TYPES.includes(ticket.type);
}

export interface BoardingPass {
  /** « Luc Desmarais » */
  passengerName: string;
  /** Référence de réservation (PNR). */
  pnr: string;
  /** Aéroport de départ, code IATA (« YUL »). */
  from: string;
  /** Aéroport d'arrivée, code IATA (« FRA »). */
  to: string;
  /** Compagnie (« AC »). */
  carrier: string;
  /** Numéro de vol complet (« AC834 »). */
  flightNumber: string;
  /** Jour de l'année du vol (1 à 366) : le code-barres ne contient pas l'année. */
  dayOfYear: number;
  seat: string;
  compartment: string;
}

function titleCase(text: string): string {
  let result = '';
  let startOfWord = true;
  for (const char of text.toLowerCase()) {
    result += startOfWord ? char.toUpperCase() : char;
    startOfWord = char === ' ' || char === '-' || char === "'";
  }
  return result;
}

/**
 * Lit le contenu d'un code-barres de carte d'embarquement (norme IATA « BCBP »,
 * utilisée par presque toutes les compagnies). Les champs sont à positions
 * fixes. Renvoie `null` si le texte n'est pas une carte d'embarquement.
 */
export function parseBCBP(value: string): BoardingPass | null {
  if (typeof value !== 'string' || value.length < 52 || value[0] !== 'M') return null;
  if (!/^[1-4]$/.test(value[1])) return null;
  const rawName = value.slice(2, 22).trim();
  const pnr = value.slice(23, 30).trim();
  const from = value.slice(30, 33);
  const to = value.slice(33, 36);
  const carrier = value.slice(36, 39).trim();
  const flight = value.slice(39, 44).trim();
  const day = value.slice(44, 47).trim();
  const compartment = value.slice(47, 48).trim();
  const rawSeat = value.slice(48, 52).trim();
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return null;
  if (!/^\d{1,3}$/.test(day) || !rawName || !carrier) return null;
  const dayOfYear = Number(day);
  if (dayOfYear < 1 || dayOfYear > 366) return null;
  const [lastName, firstName = ''] = rawName.split('/');
  const passengerName = titleCase(`${firstName} ${lastName}`.trim());
  const flightDigits = flight.replace(/^0+(?=\d)/, '');
  return {
    passengerName,
    pnr,
    from,
    to,
    carrier,
    flightNumber: `${carrier}${flightDigits}`,
    dayOfYear,
    seat: rawSeat.replace(/^0+/, ''),
    compartment,
  };
}

/**
 * Date du vol à partir du jour de l'année. On prend l'occurrence la plus
 * logique autour de la date de référence : cette année, sauf si elle est
 * passée depuis plus de deux mois (le billet est alors pour l'an prochain).
 */
export function bcbpDate(dayOfYear: number, reference: Date): ISODate {
  const year = reference.getFullYear();
  const thisYear = addDays(`${year}-01-01`, dayOfYear - 1);
  const limit = addDays(toISODate(reference), -60);
  return thisYear >= limit ? thisYear : addDays(`${year + 1}-01-01`, dayOfYear - 1);
}

const TYPE_KEYWORDS: [TicketType, RegExp][] = [
  ['flight', /\b(vol|vols|flight|boarding|embarquement|avion|airlines?|airways|ryanair|easyjet|transavia|vueling|lufthansa)\b|air ?france/],
  ['train', /\b(train|sncf|tgv|inoui|ouigo|eurostar|thalys|rail|renfe|trenitalia|italo|ter|intercites)\b/],
  ['bus', /\b(bus|autocar|flixbus|blablabus|navette)\b/],
  ['boat', /\b(ferry|bateau|boat|traversee|croisiere|corsica ferries)\b/],
  ['hotel', /\b(hotel|hostel|auberge|booking|airbnb|hebergement|logement|chambre|check-?in)\b/],
  ['concert', /\b(concert|festival|spectacle|theatre|opera|match|stade|musee|museum|expo|exposition|visite|parc)\b/],
];

/** Devine le type de billet d'après un nom de fichier ou un titre (français ou anglais). */
export function guessTicketType(text: string): TicketType {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_.]+/g, ' ');
  for (const [type, pattern] of TYPE_KEYWORDS) {
    if (pattern.test(normalized)) return type;
  }
  return 'other';
}

/** Type d'événement du planning correspondant à un type de billet. */
export function ticketTypeToPlanType(type: TicketType): PlanEventType {
  switch (type) {
    case 'flight':
      return 'flight';
    case 'train':
      return 'train';
    case 'bus':
      return 'bus';
    case 'boat':
      return 'boat';
    case 'hotel':
      return 'lodging';
    case 'concert':
      return 'activity';
    default:
      return 'other';
  }
}

const TYPE_LABEL: Record<TicketType, string> = {
  flight: 'Vol',
  train: 'Train',
  bus: 'Bus',
  boat: 'Bateau',
  concert: 'Billet',
  hotel: 'Hôtel',
  other: 'Billet',
};

/** Titre proposé pour un billet : « Vol AC834 YUL → FRA », « Train Paris → Lyon », « Hôtel ». */
export function suggestTicketTitle(
  type: TicketType,
  details: { from?: string; to?: string; reference?: string } = {},
): string {
  const parts = [TYPE_LABEL[type]];
  if (details.reference?.trim()) parts.push(details.reference.trim());
  const from = details.from?.trim();
  const to = details.to?.trim();
  if (from && to) parts.push(`${from} → ${to}`);
  else if (to) parts.push(`→ ${to}`);
  return parts.join(' ');
}
