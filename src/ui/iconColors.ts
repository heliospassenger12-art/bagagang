/**
 * La couleur de chaque icône posée sur son carré (`IconTile`) : la même icône a la même couleur partout.
 * Couleurs d'illustration, identiques en mode clair et sombre (comme `familyColors.ts`).
 */
import { homeColors, memoryColors, roundColor, stayColors } from './familyColors';

type Fill = { fill: string; ink: string };

const lagon: Fill = memoryColors.memories;
const corail: Fill = memoryColors.films;
const soleil: Fill = memoryColors.postcards;
const violet: Fill = memoryColors.all;
const bleu: Fill = homeColors.tops;
const vert: Fill = homeColors.join;
const rose: Fill = homeColors.install;
const framboise: Fill = stayColors.hotel;

/** Clé : le nom Ionicons sans `-outline`. */
const BY_ICON: Readonly<Record<string, Fill>> = {
  // Les gens, la discussion
  person: lagon, people: violet, 'person-circle': lagon, 'person-add': vert, happy: soleil, 'chatbubble-ellipses': framboise, chatbubbles: framboise, chatbubble: framboise, 'chatbox-ellipses': framboise, call: vert, videocam: corail,
  accessibility: bleu, bandage: corail,
  // Les moyens de transport
  airplane: bleu, train: corail, subway: violet, bus: soleil, car: corail, 'car-sport': corail, boat: bleu, bicycle: vert, walk: vert, navigate: bleu, map: vert, key: violet, bed: violet, home: corail,
  // L'argent, les papiers
  wallet: vert, card: bleu, cash: vert, receipt: soleil, 'logo-paypal': bleu, ticket: soleil, 'id-card': bleu, book: violet, document: bleu, 'document-text': bleu, 'document-attach': bleu, documents: bleu, 'document-lock': violet, copy: soleil, pricetag: soleil, pricetags: soleil,
  // Le temps qu'il fait, le paysage
  sunny: soleil, snow: bleu, water: bleu, umbrella: soleil, triangle: violet, flame: corail, 'trail-sign': vert, footsteps: vert, telescope: soleil, paw: soleil, speedometer: framboise, business: violet, cafe: soleil,
  // Les humeurs
  sad: violet, 'remove-circle': bleu, 'thumbs-up': vert,
  // Le temps, les lieux
  calendar: corail, time: lagon, alarm: soleil, notifications: soleil, location: corail, pin: corail, flag: vert, earth: bleu, globe: bleu, compass: bleu, search: lagon,
  // Les envies
  heart: rose, restaurant: soleil, cart: vert, basket: vert, star: soleil, sparkles: violet, 'musical-notes': framboise, 'musical-note': framboise, flash: soleil, leaf: vert, storefront: soleil, medkit: corail, fitness: corail,
  // Les souvenirs
  images: lagon, image: lagon, camera: lagon, film: corail, mail: soleil, 'color-palette': violet,
  // L'appli
  settings: lagon, contrast: violet, 'lock-closed': violet, 'shield-checkmark': vert, 'cloud-download': bleu, cloud: bleu, 'cloud-upload': bleu, 'cloud-done': vert, 'phone-portrait': lagon, 'volume-high': framboise, 'information-circle': bleu, create: lagon, share: bleu, 'share-social': bleu, checkbox: vert, briefcase: soleil, trash: corail, download: bleu, exit: corail, 'log-out': corail, 'log-in': vert,
};

export function iconColors(name: string): Fill {
  const base = name.replace(/-(outline|sharp)$/, '');
  const known = BY_ICON[base];
  if (known) return known;
  let sum = 0;
  for (const letter of base) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return roundColor(sum);
}

/** Les couleurs des bandeaux, page par page : une famille de pages = une couleur. */
export const pageColors = {
  trip: lagon,
  account: lagon,
  program: corail,
  tickets: bleu,
  lists: soleil,
  money: vert,
  gang: violet,
  feedback: framboise,
  transport: bleu,
  tops: bleu,
  ideas: corail,
  countries: violet,
  papers: bleu,
  wishes: framboise,
  daily: vert,
  offline: lagon,
  recap: violet,
  route: corail,
  cards: soleil,
  films: corail,
  photos: lagon,
} as const satisfies Readonly<Record<string, Fill>>;

export type PageLook = keyof typeof pageColors;
