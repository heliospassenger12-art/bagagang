/**
 * « Où dormez-vous ? » : les sortes de logement, et « Mes logements » : ceux où l'on retourne (chez mamie, le camping de l'été), gardés sur
 * l'appareil pour un autre voyage. Une sorte, un nom, une adresse ; jamais de dates.
 */
import { foldText } from './airportAccess';
import type { ID } from './types';

/** Rien n'est enregistré à part dans un voyage : la sorte donne le TITRE de l'étape. */
export const STAY_KINDS = {
  own: ['home', 'camper', 'tent', 'boat', 'other'],
  rental: ['flat', 'hotel', 'campsite', 'camper', 'other'],
} as const;
/** À qui est le logement : rien à réserver (chez soi, chez des proches) ou une location. */
export type StayWho = keyof typeof STAY_KINDS;
export type StayKind = (typeof STAY_KINDS)[StayWho][number];

export interface Stay {
  who: StayWho;
  kind: StayKind;
  /** « Chez mamie » ; vide : la sorte suffit. */
  name: string;
  address: string;
}
export interface SavedStay extends Stay {
  id: ID;
}

export const MAX_SAVED_STAYS = 12;

/** Texte tapé avec d'autres majuscules, accents ou espaces : le même. */
const same = (a: string, b: string) => a.trim() === b.trim() || (foldText(a) !== '' && foldText(a) === foldText(b));

/** Un nom ou une adresse : sinon, on ne saurait pas lequel c'est. */
export function canSaveStay({ name, address }: Pick<Stay, 'name' | 'address'>): boolean {
  return name.trim() !== '' || address.trim() !== '';
}

/** Déjà gardé tel quel : rien à proposer. */
export function findSavedStay(list: readonly SavedStay[], stay: Stay): SavedStay | undefined {
  return list.find((one) => one.who === stay.who && one.kind === stay.kind && same(one.name, stay.name) && same(one.address, stay.address));
}

/** Le même nom ou la même adresse, du même côté (chez soi, ou location). */
export function isSamePlace(one: Stay, stay: Stay): boolean {
  return one.who === stay.who && ((stay.name.trim() !== '' && same(one.name, stay.name)) || (stay.address.trim() !== '' && same(one.address, stay.address)));
}

/**
 * La sorte d'une location importée, d'après les mots de son nom ou de son site (« Camping des Pins », « Airbnb ») ; rien ne le dit : « Autre ».
 * Elle ne sert qu'à l'image et se change d'un toucher.
 */
export function rentalKindOf(name: string, provider: string): (typeof STAY_KINDS)['rental'][number] {
  const words = ` ${foldText(`${name} ${provider}`).replace(/hotel de ville/g, ' ')} `;
  if (/[^a-z](camping|campground|campsite)[^a-z]/.test(words)) return 'campsite';
  if (/[^a-z]hotel[^a-z]/.test(words)) return 'hotel';
  if (/[^a-z](airbnb|abritel|vrbo|gites?|appartement|apartment|appart|maison|villa|studio|chalet|loft|house|flat)[^a-z]/.test(words)) return 'flat';
  return 'other';
}

/** Le dernier gardé en tête. Le même nom ou la même adresse, du même côté : il remplace l'ancien, sans doublon. */
export function withSavedStay(list: readonly SavedStay[], stay: SavedStay): SavedStay[] {
  return [stay, ...list.filter((one) => one.id !== stay.id && !isSamePlace(one, stay))].slice(0, MAX_SAVED_STAYS);
}
