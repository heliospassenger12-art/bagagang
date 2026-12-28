/**
 * Excursion guidée (sortie bateau, safari, randonnée guidée, motoneige…) rangée dans le programme. Logique PURE,
 * testée dans excursion.test.ts.
 *
 * STOCKAGE. La base en ligne n'accepte que ses propres types d'événements (`plan_event_type`) et ses propres colonnes :
 * une excursion est donc une « activité » ordinaire, dont les champs portent l'essentiel :
 * - `startsAt` et `location` : le RENDEZ-VOUS (rappels, agenda et carte marchent donc aussi dans une ancienne version) ;
 * - `endsAt` : le retour ; `reference` : la référence.
 * Le reste (sorte, prestataire, heure de départ de la sortie, à emporter) est écrit EN CLAIR au début des notes :
 *
 *   [Excursion · Safari]
 *   Prestataire : …
 *   Départ : 09:00
 *   À emporter : eau ; casquette
 *
 *   notes libres
 *
 * Une ancienne version de l'app affiche ce texte tel quel, dans les notes : lisible, rien n'est perdu.
 */
import { slotInstant, slotOf } from './places';
import type { ISODateTime, PlanEvent } from './types';

export const EXCURSION_KINDS = ['boat', 'safari', 'hike', 'snowmobile', 'sledDogs', 'sleigh', 'dayTrip', 'other'] as const;
export type ExcursionKind = (typeof EXCURSION_KINDS)[number];

const SNOW_KINDS: readonly ExcursionKind[] = ['sledDogs', 'snowmobile', 'sleigh'];

/**
 * Les sorties à proposer ici, à cette date, les plus parlantes d'abord : la neige seulement en hiver et loin des tropiques (en tête dans le
 * Grand Nord), le safari en tête en Afrique et en fin de liste ailleurs. Lieu ou dates inconnus : tout. « Autre » reste toujours, à la fin.
 */
export function excursionKindsFor(center: { latitude: number; longitude: number } | null, start: string | null): ExcursionKind[] {
  if (!center) return [...EXCURSION_KINDS];
  const { latitude, longitude } = center;
  const month = start ? Number(start.slice(5, 7)) : null;
  const winter = month === null || (latitude >= 0 ? month === 12 || month <= 4 : month >= 6 && month <= 10);
  const snow = winter && Math.abs(latitude) >= 35 ? SNOW_KINDS : [];
  const africa = latitude >= -36 && latitude <= 16 && longitude >= -18 && longitude <= 52;
  const usual: ExcursionKind[] = ['boat', 'hike', 'dayTrip'];
  return [...(africa ? (['safari'] as const) : []), ...(Math.abs(latitude) >= 60 ? [...snow, ...usual] : [...usual, ...snow]), ...(africa ? [] : (['safari'] as const)), 'other'];
}

/** Mots ENREGISTRÉS dans les notes : ne pas les changer, d'anciennes excursions les contiennent. */
const STORED_KIND: Record<Exclude<ExcursionKind, 'other'>, string> = {
  boat: 'Sortie bateau',
  safari: 'Safari',
  hike: 'Randonnée guidée',
  snowmobile: 'Motoneige',
  sledDogs: 'Chiens de traîneau',
  sleigh: 'Balade en traîneau',
  dayTrip: 'Visite à la journée',
};

export const PROVIDER_MAX = 80;
export const BRING_MAX = 300;
/** Au-delà, l'heure de départ ne va pas avec le rendez-vous (« rendez-vous 14 h, départ 9 h »). */
const MAX_WAIT_MINUTES = 12 * 60;

export interface ExcursionDetails {
  kind: ExcursionKind;
  /** Agence, guide… en texte libre ; vide si non renseigné. */
  provider: string;
  /** Début de la sortie, « HH:MM » à l'heure du lieu ; `null` si non renseigné. */
  startTime: string | null;
  /** Ce qu'il faut apporter, un objet par entrée. */
  bring: string[];
  /** Notes libres de la personne, sans le bloc de l'excursion. */
  notes: string;
}

type WithNotes = { type: PlanEvent['type']; notes?: string };

const HEADER = /^\[Excursion(?:\s*·\s*(.+?))?\]$/;
const LINE = /^(Prestataire|Départ|À emporter)\s*:\s*(.*)$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

/** « eau, casquette ; jumelles » (ou une ligne par objet) → objets, sans vide ni doublon. */
export function splitBring(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of text.split(/[;,\n•]+/)) {
    const label = oneLine(part).replace(/^[-–*]\s*/, '').replace(/\.$/, '');
    const key = label.toLocaleLowerCase('fr');
    if (!label || seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}

/** `true` pour une activité rangée comme excursion. */
export function isExcursion(event: WithNotes): boolean {
  return event.type === 'activity' && !!event.notes && HEADER.test(event.notes.trimStart().split('\n', 1)[0].trim());
}

/** Détails d'une excursion, `null` pour tout autre événement. Tolère des notes retouchées dans une ancienne version. */
export function readExcursion(event: WithNotes): ExcursionDetails | null {
  if (event.type !== 'activity' || !event.notes) return null;
  const lines = event.notes.replace(/\r\n?/g, '\n').trimStart().split('\n');
  const header = HEADER.exec(lines[0].trim());
  if (!header) return null;
  const kind = (Object.keys(STORED_KIND) as (keyof typeof STORED_KIND)[]).find((key) => STORED_KIND[key] === header[1]);
  const details: ExcursionDetails = { kind: kind ?? 'other', provider: '', startTime: null, bring: [], notes: '' };
  let index = 1;
  for (; index < lines.length; index += 1) {
    const line = LINE.exec(lines[index].trim());
    if (!line) break;
    const value = line[2].trim();
    if (line[1] === 'Prestataire') details.provider = value;
    else if (line[1] === 'Départ') details.startTime = CLOCK.test(value) ? value : null;
    else details.bring = splitBring(value);
  }
  details.notes = lines.slice(index).join('\n').trim();
  return details;
}

/** Notes à enregistrer pour une excursion (bloc lisible, puis les notes libres). */
export function writeExcursionNotes(details: ExcursionDetails): string {
  const lines = [details.kind === 'other' ? '[Excursion]' : `[Excursion · ${STORED_KIND[details.kind]}]`];
  const provider = oneLine(details.provider).slice(0, PROVIDER_MAX).trim();
  if (provider) lines.push(`Prestataire : ${provider}`);
  if (details.startTime && CLOCK.test(details.startTime)) lines.push(`Départ : ${details.startTime}`);
  const bring = splitBring(details.bring.join(';')).join(' ; ');
  if (bring) lines.push(`À emporter : ${bring}`);
  const notes = details.notes.trim();
  return notes ? `${lines.join('\n')}\n\n${notes}` : lines.join('\n');
}

/**
 * Instant du départ de la sortie : l'heure notée, le jour du rendez-vous (ou le lendemain, pour un rendez-vous tard le
 * soir). `null` sans heure, ou si elle tombe avant le rendez-vous ou après le retour.
 */
export function excursionDeparture(
  event: Pick<PlanEvent, 'startsAt' | 'startTimezone' | 'endsAt'>,
  startTime: string | null,
): ISODateTime | null {
  if (!startTime || !CLOCK.test(startTime)) return null;
  const meeting = Date.parse(event.startsAt);
  if (Number.isNaN(meeting)) return null;
  const minutes = Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3));
  const { day } = slotOf(event.startsAt, event.startTimezone);
  let at = Date.parse(slotInstant(day, minutes, event.startTimezone));
  if (at < meeting) at += 24 * 3_600_000;
  if (Number.isNaN(at) || at - meeting > MAX_WAIT_MINUTES * 60_000) return null;
  if (event.endsAt && at > Date.parse(event.endsAt)) return null;
  return new Date(at).toISOString();
}

/** Rappels proposés : la veille pour préparer ses affaires, une heure avant pour partir. Modifiables. */
export const EXCURSION_REMINDERS: readonly { offsetMinutes: number; label: string }[] = [
  { offsetMinutes: 24 * 60, label: 'Préparer l’excursion' },
  { offsetMinutes: 60, label: 'Départ pour le rendez-vous' },
];

/**
 * Une réservation importée sans heure écrite est rangée à 0 h, sans rappel : la fiche dit alors « heure à préciser »
 * plutôt que d'afficher minuit.
 */
export function meetingTimeKnown(event: Pick<PlanEvent, 'startsAt' | 'startTimezone' | 'reminders'>): boolean {
  return event.reminders.length > 0 || slotOf(event.startsAt, event.startTimezone).minutes !== 0;
}

/** Itinéraire vers une ADRESSE ÉCRITE (rendez-vous pas encore placé sur la carte), dans Plans ou Google Maps. */
export function addressRouteUrls(address: string): { apple: string; google: string } | null {
  const text = oneLine(address);
  if (text.length < 3) return null;
  const to = encodeURIComponent(text);
  return { apple: `https://maps.apple.com/?daddr=${to}`, google: `https://www.google.com/maps/dir/?api=1&destination=${to}` };
}

// ---------------------------------------------------------------------------
// Trouver une excursion : recherches web neutres
// ---------------------------------------------------------------------------

const SEARCH_WORDS: Record<ExcursionKind, string> = {
  boat: 'excursion bateau',
  safari: 'safari',
  hike: 'randonnée guidée',
  snowmobile: 'excursion motoneige',
  sledDogs: 'chiens de traîneau',
  sleigh: 'balade en traîneau',
  dayTrip: 'excursion à la journée',
  other: 'excursion avec guide',
};

/** « safari Nairobi mars 2027 » : le type, la ville et le mois du séjour. Rien sur la personne, aucun lieu de rendez-vous. */
export function excursionSearchQuery(kind: ExcursionKind, placeName: string, month: string): string {
  return oneLine(`${SEARCH_WORDS[kind]} ${placeName} ${month}`);
}
