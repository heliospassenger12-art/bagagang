/**
 * À quelle heure va-t-on dans ce genre d'endroit ? On déjeune à midi et demi, on boit un verre le soir, un zoo n'ouvre pas à 9 h.
 *
 * Sert SEULEMENT à proposer une heure dans « Ajouter au programme » (`firstFreeSlot`) : jamais écrite comme un horaire du lieu, et
 * la personne la change d'un toucher. Quand ses horaires sont écrits sans ambiguïté, ce sont eux qui commandent. Fichier PUR.
 */
import type { StartRange } from './freeSlot';
import { openingOn } from './osmHours';
import type { Place, PlaceKind, PreciseKind } from './places';
import { OUTDOOR_TRADES } from './trades';
import type { ISODate } from './types';

const between = (from: number, to: number): StartRange => ({ from: from * 60, to: to * 60 });

const LUNCH = between(12.5, 13.5);
const DINNER = between(19.5, 20.5);
/** Un musée, une église : ouverts à 10 h, on y entre avant 16 h. */
const VISIT = [between(10, 16)];
/** Dehors, sans porte ni guichet. */
const STROLL = [between(10, 18)];
/** Une journée de grand air se commence le matin. */
const OUTDOORS = [between(9, 14)];
/** On s'amuse l'après-midi. */
const PLAY = [between(14, 18.5)];
const SHOP = [between(10, 18)];

/** Les heures de chaque genre, la plus habituelle d'abord. */
const USUAL: Readonly<Record<PlaceKind, readonly StartRange[]>> = {
  restaurant: [LUNCH, DINNER],
  pizzeria: [LUNCH, DINNER],
  streetFood: [LUNCH, between(19, 20.5)],
  gelateria: [between(15, 18)],
  cafe: [between(10, 11.5), between(15, 17.5)],
  bar: [between(18.5, 21.5)],
  market: [between(9, 11.5)],
  bakery: [between(9, 11), between(16, 18)],
  monument: VISIT,
  museum: VISIT,
  church: VISIT,
  library: VISIT,
  artsCentre: VISIT,
  aquarium: VISIT,
  stadium: VISIT,
  winery: [between(10, 17)],
  zoo: [between(10, 14)],
  themePark: [between(10, 14)],
  waterPark: [between(10, 14)],
  park: STROLL,
  viewpoint: STROLL,
  lake: STROLL,
  neighborhood: STROLL,
  harbor: STROLL,
  beach: STROLL,
  playground: STROLL,
  dogPark: STROLL,
  experience: VISIT,
  swimming: [between(10, 17)],
  pool: [between(10, 17)],
  waterSport: OUTDOORS,
  golf: OUTDOORS,
  horseRiding: OUTDOORS,
  climbing: OUTDOORS,
  adventurePark: OUTDOORS,
  zipLine: OUTDOORS,
  paragliding: OUTDOORS,
  skydiving: OUTDOORS,
  bungee: OUTDOORS,
  viaFerrata: OUTDOORS,
  nordicSki: OUTDOORS,
  snowshoe: OUTDOORS,
  skiTour: OUTDOORS,
  snowPark: OUTDOORS,
  skiSchool: OUTDOORS,
  sledRun: [between(10, 15)],
  sleighRide: [between(14, 18)],
  iceRink: PLAY,
  iceSkating: PLAY,
  miniGolf: PLAY,
  indoorPlay: [between(10, 17)],
  escapeGame: [between(14, 20)],
  arcade: PLAY,
  bowling: [between(14, 20.5)],
  karting: PLAY,
  spa: [between(14, 18), between(10, 12)],
  gym: [between(9, 18)],
  cinema: [between(20, 20.5), between(14, 18)],
  theatre: [between(20, 20.5)],
  opera: [between(20, 20.5)],
  shopping: SHOP,
  themedShop: SHOP,
  farmShop: SHOP,
  skiShop: [between(9, 18)],
  supermarket: SHOP,
  grocery: SHOP,
  pharmacy: SHOP,
  vet: SHOP,
  petShop: SHOP,
  adaptedToilets: SHOP,
  medicalShop: SHOP,
  guide: SHOP,
  travelAgency: SHOP,
  localShop: SHOP,
  resortFun: PLAY,
};

/** Un sommet, un glacier, un parc national : rangés avec les points de vue, mais c'est une sortie de la journée. */
const BIG_OUTDOORS: readonly PreciseKind[] = ['mountain', 'nationalpark', 'volcano', 'canyon', 'glacier', 'hike', 'ski', ...OUTDOOR_TRADES];
const AT_NIGHT: readonly PreciseKind[] = ['nightclub', 'casino'];

/** Rien ne se propose après 23 h 30. */
const LATEST = 23 * 60 + 30;

/**
 * Les heures où l'on peut commencer ce jour-là, la plus habituelle d'abord. Vide : fermé ce jour-là. Quand ses horaires sont connus,
 * on arrive une heure avant la fermeture au plus tard (ou le temps de la visite, si elle est plus courte).
 */
export function visitStarts(place: Pick<Place, 'kind' | 'hours' | 'topKind'>, day: ISODate, durationMin: number): readonly StartRange[] {
  const usual = place.topKind && BIG_OUTDOORS.includes(place.topKind) ? OUTDOORS : place.topKind && AT_NIGHT.includes(place.topKind) ? [between(21, 23)] : USUAL[place.kind];
  const open = openingOn(place.hours, day);
  if (!open) return usual;
  const stay = Math.min(durationMin, 60);
  const inside = open.map(({ start, end }) => ({ from: start, to: Math.min(end - stay, LATEST) })).filter(({ from, to }) => from <= to);
  const both = usual.flatMap((range) => inside.map((span) => ({ from: Math.max(range.from, span.from), to: Math.min(range.to, span.to) }))).filter(({ from, to }) => from <= to);
  if (both.length > 0) return both;
  // Un bar qui ferme à 18 h : au plus près de son heure habituelle.
  const best = usual[0]?.from ?? 0;
  return inside.map(({ from, to }) => ({ from: Math.min(Math.max(best, from), to), to }));
}

/** Des portes et un guichet : sans horaires connus, on n'y envoie personne en fin de journée. */
const CLOSES_EARLY: readonly string[] = ['monument', 'museum', 'church', 'library', 'artsCentre', 'aquarium', 'zoo', 'themePark', 'waterPark'];
const LAST_ENTRY = 16 * 60;

/** Peut-on proposer d'y commencer à cette heure ? Ses horaires commandent ; sans eux, un musée ou un monument se visite avant 16 h. */
export function mayStartAt(place: { kind?: string; hours?: string | null }, day: ISODate, minutes: number, durationMin: number): boolean {
  const open = openingOn(place.hours, day);
  if (!open) return !CLOSES_EARLY.includes(place.kind ?? '') || minutes <= LAST_ENTRY;
  return open.some(({ start, end }) => start <= minutes && minutes + Math.min(durationMin, 60) <= end);
}

const SHUT_IN_WINTER = /\b(gorges?|grottes?|gouffres?|aven|cavernes?|accrobranche|parc aquatique|water ?park|aquapark)\b/iu;
const SUMMER_KINDS: readonly string[] = ['waterPark', 'themePark', 'adventurePark', 'zipLine', 'viaFerrata', 'miniGolf'];

/**
 * Beaucoup de gorges, de grottes et de parcs de plein air ferment à la mauvaise saison, et la carte ne l'écrit presque jamais. On ne dit
 * donc pas « fermé » : on dit de vérifier. Novembre à mars au nord, mai à septembre au sud ; rien près de l'équateur, ni si l'on a ses dates.
 */
export function oftenShutThen(place: { name: string; kind?: string; topKind?: string; hours?: string | null; latitude: number }, day: ISODate): boolean {
  if (Math.abs(place.latitude) < 30) return false;
  const month = Number(day.slice(5, 7));
  const cold = place.latitude > 0 ? month >= 11 || month <= 3 : month >= 5 && month <= 9;
  return cold && !openingOn(place.hours, day) && (SUMMER_KINDS.includes(place.kind ?? '') || place.topKind === 'canyon' || SHUT_IN_WINTER.test(place.name));
}
