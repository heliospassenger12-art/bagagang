/**
 * Un billet de train, d'avion, de bus ou de bateau, lu ligne par ligne : « 08:20 PARIS EST »,
 * « Départ 11:35 Paris Orly (ORY) Terminal 1 », « Paris → Lyon / 08:00 – 10:04 ». On en tire la gare et
 * l'heure de départ, la gare et l'heure d'arrivée, à l'aller et au retour.
 *
 * Rien n'est deviné : une gare ou une heure qui n'est pas écrite reste vide, et un texte dont l'ordre
 * n'est pas clair ne donne rien (mieux vaut « heure à compléter » qu'un train manqué).
 *
 * Logique pure (aucun import React/Expo), testée dans `bookingLegs.test.ts`.
 */
import {
  ARRIVAL_LABEL,
  datesInLine,
  DEPARTURE_LABEL,
  ignoredLines,
  MAX_SPAN_DAYS,
  spanDays,
  timeInLine,
  withoutDates,
} from './bookingDates';
import type { ISODate } from './types';

/** Les deux bouts d'un trajet, tels qu'ils sont écrits ; vide ou `null` quand le document ne le dit pas. */
export interface BookingLeg {
  from: string;
  to: string;
  /** Heure d'arrivée (« 10:06 »), à l'heure du lieu d'arrivée. */
  arrival: string | null;
  /** Jours entre le départ et l'arrivée : 0, ou 1 pour un vol arrivé le lendemain. */
  arrivalDays: number;
}

/** Un trajet lu, avec son jour et son heure de départ. */
export interface FoundLeg extends BookingLeg {
  date: ISODate;
  departure: string | null;
}

export function emptyLeg(): BookingLeg {
  return { from: '', to: '', arrival: null, arrivalDays: 0 };
}

/** Un arrêt lu : une heure, et le lieu écrit à côté. */
interface Stop {
  date: ISODate | null;
  time: string;
  place: string;
  role: 'from' | 'to' | null;
  /** Rubrique où il se trouve : « Aller », puis « Retour ». */
  part: number;
}

/** Rubrique d'un document : ce qui suit parle d'un autre trajet. */
const HEADING = /^(?:(?:votre |le |trajet |voyage |vol |train |bus |billet )?(aller|retour)|outbound|inbound|return)(?![\p{L}-])(?!\s*:?\s*(?:simple|et retour|\/))/iu;
const ROUND = /aller\s*(?:[-/]|et|\+)\s*retour|round\s?trip/i;

const TIME = String.raw`\d{1,2}\s?(?::|h)\s?\d{2}(?:\s?(?:am|pm)\b)?`;
const TIMES = new RegExp(`(?<![\\d:.,/-])${TIME}(?![\\d:])`, 'gi');
/** « 08:00 – 10:04 » : du départ à l'arrivée. */
const TIME_RANGE = new RegExp(`^\\D{0,12}(${TIME})\\s*(?:–|—|-|→|->|>|➔|➜|à|au|to)\\s*(${TIME})\\D{0,3}$`, 'i');
/** « Paris Est → Strasbourg ». */
const ROUTE = /(\p{Lu}[^→>➔➜\n]*?)\s*(?:→|->|>|➔|➜)\s*(\p{Lu}[^→>➔➜\n]*)/u;

/** Mots qui commencent une ligne de billet sans être une gare. */
const NOT_A_PLACE =
  /^(?:aller|retour|voiture|wagon|coach|place|places|si[èe]ges?|seats?|classe|class|vol|vols|flight|train|tgv|ter|inoui|ouigo|intercit[ée]s?|eurostar|thalys|ice|bus|car|autocar|flixbus|blablacar|ferry|bateau|navette|dur[ée]e|duration|total|prix|price|tarif|montant|billets?|e-?billet|ticket|passagers?|voyageurs?|passenger|m|mr|mme|mlle|mrs|ms|dossier|r[ée]f[ée]rence|r[ée]servation|booking|confirmation|embarquement|boarding|enregistrement|check|porte|gate|quai|voie|platform|terminal|hall|fermeture|ouverture|correspondance|changement|escale|connection|layover|arr[êe]ts?|stop|pause|pr[ée]sentez|pr[ée]sentation|bagages?|baggage|adultes?|enfants?|b[ée]b[ée]s?|animal|option|carte|opt[ée]|op[ée]r[ée]|operated|heure|horaires?|date|jour|avant|apr[èe]s|jusqu|limite|prise|restitution|retrait|pickup|pick|return|outbound|inbound|merci|bon|votre|vos|le|la|les|un|une|nous|vous|ce|cet|cette|si|veuillez|attention|important|note|info|infos|informations?)(?![\p{L}])/iu;
/** Petits mots permis à l'intérieur d'un nom de gare. */
const LINK_WORD = /^(?:de|du|des|d|la|le|les|l|en|sur|sous|l[èe]s|lez|aux?|à|et|am|an|der|die|di|do|da|dos|das|del|della|dei|el|y|of|the|upon|sul|sulla|ob|bei|v|n)$/i;

const letters = (text: string) => text.match(/\p{L}/gu)?.length ?? 0;

/** « PARIS GARE DE LYON » → « Paris Gare de Lyon » ; un nom déjà bien écrit ne change pas. */
function readableName(text: string): string {
  if (text !== text.toUpperCase() || letters(text) < 4) return text;
  return text
    .split(/(\([^)]*\)|[\s'’/-]+)/)
    .map((word, index) => (word.startsWith('(') || letters(word) === 0 ? word : index > 0 && LINK_WORD.test(word) && word.length > 1 ? word.toLowerCase() : word[0] + word.slice(1).toLowerCase()))
    .join('');
}

/** Le nom du lieu écrit près d'une heure, ou vide si ce n'en est pas un (« Voiture 12 », « Durée »). */
function placeName(text: string): string {
  const name = text
    .replace(ARRIVAL_LABEL, ' ')
    .replace(DEPARTURE_LABEL, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:：,;.•·–—|/-]+/, '')
    .replace(/^(?:(?:à|a|at|de|du|d['’]|from|to|vers|le|gare\s*:|station\s*:|a[ée]roport\s*:)(?:\s+|(?<=['’:])))+/i, '')
    .replace(/(?:[\s:：,;•·–—|/-]+|\s(?:à|a|at|vers|le|from|to))+$/i, '')
    .trim();
  if (letters(name) < 3 || name.length > 80 || !/^\p{Lu}/u.test(name) || NOT_A_PLACE.test(name)) return '';
  // Une gare s'écrit avec des majuscules : une phrase (« Présentez-vous au quai ») n'en est pas une.
  const words = name.replace(/\([^)]*\)/g, ' ').split(/[\s'’/-]+/).filter(Boolean);
  if (words.length > 9 || !words.every((word) => /^[\p{Lu}\d(]/u.test(word) || LINK_WORD.test(word) || /^(?:gare|terminal|hall|aeroport|aéroport)$/i.test(word))) return '';
  return readableName(name);
}

const isBareTime = (line: string) => new RegExp(`^${TIME}$`, 'i').test(line);

/** Arrêts écrits sur une ligne : l'heure puis le lieu (« 08:20 Paris Est »), ou l'inverse (« Paris Est 08:20 »). */
function stopsOnLine(line: string): Pick<Stop, 'time' | 'place' | 'role'>[] {
  const found = [...line.matchAll(TIMES)];
  const role = (text: string): Stop['role'] => (DEPARTURE_LABEL.test(text) ? 'from' : ARRIVAL_LABEL.test(text) ? 'to' : null);
  const before = found.length ? line.slice(0, found[0].index) : '';
  // Le lieu est-il écrit avant ou après l'heure ? La première heure de la ligne le dit.
  const placeFirst = placeName(before) !== '';
  return found.flatMap((match, index) => {
    const from = index ? found[index - 1].index + found[index - 1][0].length : 0;
    const left = line.slice(from, match.index);
    const right = line.slice(match.index + match[0].length, found[index + 1]?.index);
    const time = timeInLine(match[0]);
    const place = placeName(placeFirst ? left : right);
    // « Départ » s'écrit devant l'heure ; sur deux colonnes, celui de la suite ne compte pas.
    const label = role(left) ?? (placeFirst ? null : role(right));
    return time !== null && (place || label) ? [{ time, place, role: label }] : [];
  });
}

/**
 * Heures et lieux chacun sur sa ligne (billet affiché sur un téléphone). L'ordre doit être net :
 * « heure, lieu, heure, lieu », « lieu, heure, lieu, heure », ou les deux heures puis les deux lieux.
 */
function pairUp(block: readonly { time?: string; place?: string }[]): { time: string; place: string }[] {
  const shape = block.map((entry) => (entry.time ? 'T' : 'P')).join('');
  if (shape === 'TTPP' || shape === 'PPTT') {
    const times = block.filter((entry) => entry.time);
    const places = block.filter((entry) => entry.place);
    return times.map((entry, index) => ({ time: entry.time!, place: places[index].place! }));
  }
  if (!/^(?:TP)+$/.test(shape) && !/^(?:PT)+$/.test(shape)) return [];
  return Array.from({ length: block.length / 2 }, (_, index) => {
    const pair = { ...block[index * 2], ...block[index * 2 + 1] };
    return { time: pair.time!, place: pair.place! };
  });
}

function readStops(lines: readonly string[], today: ISODate): Stop[] {
  const ignored = ignoredLines(lines);
  const stops: Stop[] = [];
  let date: ISODate | null = null;
  let part = 0;
  let route: { from: string; to: string } | null = null;
  // « Départ » seul sur sa ligne : il parle de l'arrêt qui suit.
  let pending: Stop['role'] = null;
  let block: { time?: string; place?: string; dated?: boolean }[] = [];
  const closeBlock = () => {
    const [only] = block;
    if (block.length === 1 && only.time && (pending || route || (only.dated && part > 0))) {
      // Une heure seule, sous « Départ », sous « Paris → Lyon », ou avec sa date sous « Retour » : on sait de quoi elle parle.
      leave(only.time, pending ?? 'from');
      pending = null;
    }
    for (const { time, place } of pairUp(block)) {
      stops.push({ date, time, place, role: pending, part });
      pending = null;
    }
    block = [];
  };
  const leave = (time: string, role: 'from' | 'to') => {
    stops.push({ date, time, place: (role === 'to' ? route?.to : route?.from) ?? '', role, part });
    // L'autre bout de la route, sans son heure : la suite du billet la donnera peut-être.
    if (route && role === 'from') stops.push({ date, time: '', place: route.to, role: 'to', part });
    route = null;
  };

  lines.forEach((raw, index) => {
    if (ignored.has(index)) return;
    const dates = datesInLine(raw, today);
    const line = withoutDates(raw);
    if (HEADING.test(line) && !ROUND.test(line)) {
      closeBlock();
      part += 1;
      route = null;
      pending = null;
    }
    if (dates.length) {
      closeBlock();
      // « Du 22 au 25 janvier » ne dit pas quel jour on part.
      date = dates.length === 1 ? dates[0] : null;
    }
    const between = ROUTE.exec(line.replace(HEADING, '').replace(/^\s*[:：]\s*/, ''));
    if (between) {
      // « Vol VY8015 - Paris Orly > Barcelone » : le nom est après le dernier tiret ou les deux-points.
      const [whole, other] = [between[1], between[2]].map((text) => text.replace(TIMES, ' '));
      const from = placeName(whole) || placeName(whole.split(/\s[-–—|·]\s|[:：]/).at(-1) ?? '');
      const to = placeName(other) || placeName(other.split(/\s[-–—|·]\s|[:：,]/)[0]);
      if (from && to) route = { from, to };
    }
    const range = TIME_RANGE.exec(line);
    const single = [...line.matchAll(TIMES)];
    if (route && (range || (between && single.length === 2))) {
      closeBlock();
      const [first, second] = range ? [range[1], range[2]] : single.map((match) => match[0]);
      const [leaves, arrives] = [timeInLine(first), timeInLine(second)];
      if (leaves) stops.push({ date, time: leaves, place: route.from, role: 'from', part });
      if (arrives) stops.push({ date, time: arrives, place: route.to, role: 'to', part });
      route = null;
      return;
    }
    const bare = line.replace(/^(?:à|at|le|on|vers)\s+|^[\s,·–-]+|[\s,·–-]+$/gi, '');
    if (isBareTime(bare)) {
      const time = timeInLine(bare);
      if (time) block.push({ time, dated: dates.length > 0 });
      return;
    }
    const written = between ? [] : stopsOnLine(line);
    if (written.length) {
      closeBlock();
      for (const stop of written) {
        const role = stop.role ?? pending;
        // « Départ 08:20 », sous « Paris → Lyon » : la gare est celle de la route.
        stops.push({ ...stop, place: stop.place || (route && role ? route[role] : ''), role, date, part });
      }
      pending = null;
      return;
    }
    const label = /^[^\d]{0,24}$/.test(line) && !placeName(line) ? (DEPARTURE_LABEL.test(line) ? 'from' : ARRIVAL_LABEL.test(line) ? 'to' : null) : null;
    if (label && !(DEPARTURE_LABEL.test(line) && ARRIVAL_LABEL.test(line))) {
      closeBlock();
      pending = label;
      return;
    }
    const place = /\d/.test(line) || line.length > 48 ? '' : placeName(line);
    if (place) block.push({ place });
    else closeBlock();
  });
  closeBlock();
  return stops;
}

/** Les trajets écrits dans un billet, dans l'ordre : l'aller, puis le retour. Vide si rien n'est clair. */
export function readLegs(lines: readonly string[], today: ISODate): FoundLeg[] {
  const read = readStops(lines, today);
  if (!read.length) return [];
  let stops = read;
  if (read.some((stop) => stop.date === null)) {
    // Date écrite sous les gares : sûre s'il n'y en a qu'une dans tout le billet. Sinon, on ne mélange pas les jours.
    const ignored = ignoredLines(lines);
    const days = new Set(lines.flatMap((line, index) => (ignored.has(index) ? [] : datesInLine(line, today))));
    if (days.size !== 1) return [];
    const [only] = days;
    stops = read.map((stop) => ({ ...stop, date: only }));
  }

  const legs: Stop[][] = [];
  for (const stop of stops) {
    const leg = legs.at(-1);
    const last = leg?.at(-1);
    if (!leg || !last || stop.part !== last.part) {
      legs.push([stop]);
      continue;
    }
    const nights = spanDays(last.date!, stop.date!);
    // Arrivé le lendemain : le même trajet, pas un retour.
    const overnight = nights > 0 && nights <= 2 && (stop.role === 'to' || (leg.length === 1 && stop.role !== 'from'));
    if (nights === 0 || overnight) leg.push(stop);
    else legs.push([stop]);
  }

  return legs
    .map((leg): FoundLeg => {
      const first = leg[0];
      const leaves = first.role === 'to' ? null : first;
      // Correspondances : la dernière arrivée est celle du trajet.
      const last = leg.at(-1)!;
      const arrives = last !== leaves && last.role !== 'from' ? last : null;
      // « Paris → Lyon », puis « Arrivée 11:32 » : la gare est dans la route, l'heure en dessous.
      const before = leg.at(-2);
      const to = arrives?.place || (before && before !== leaves && before.time === '' ? before.place : '');
      const date = (leaves ?? first).date!;
      return {
        date,
        departure: leaves?.time || null,
        from: leaves?.place ?? '',
        to: arrives ? to : '',
        arrival: arrives?.time || null,
        arrivalDays: arrives ? Math.max(0, spanDays(date, arrives.date!)) : 0,
      };
    })
    .filter((leg) => leg.departure !== null || leg.arrival !== null);
}

/** L'aller et le retour parmi les trajets lus : le retour part un autre jour, ou sous sa rubrique « Retour ». */
export function outAndBack(legs: readonly FoundLeg[]): { out: FoundLeg; back: FoundLeg | null } | null {
  const [out, ...others] = legs;
  if (!out) return null;
  const back = others.find((leg) => leg.date >= out.date && spanDays(out.date, leg.date) <= MAX_SPAN_DAYS) ?? null;
  return { out, back };
}

/** Le nom sans son terminal ni son code, pour un titre court : « Paris Orly (ORY) Terminal 1 » → « Paris Orly ». */
export function shortPlace(place: string): string {
  const short = place
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/[\s,–-]*\b(?:terminal|hall|t)\s?\d?[a-z]?\b.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return short || place.trim();
}
