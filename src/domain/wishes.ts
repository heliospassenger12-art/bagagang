/**
 * Boîte à envies : les envies écrites en vrac (« Manger des fruits de mer », « Kayak »), sans lieu
 * précis. Logique PURE, testée dans wishes.test.ts.
 *
 * - `parseIdeas` découpe un texte (une envie par ligne, ou séparées par « ; » ou des puces).
 * - `ideaKey` regroupe deux écritures de la même envie (« Kayak » et « kayak ! »).
 * - `guessOutdoor` devine si l'envie se fait dehors : c'est ce qui la fait passer un jour de beau
 *   temps dans le brouillon de programme. Chacun peut corriger la supposition.
 */
import type { ISODateTime, WishIdea } from './types';

/** Nombre maximal d'envies écrites par personne et par voyage. */
export const MAX_IDEAS = 40;
/** Longueur maximale d'une envie. */
export const IDEA_MAX_LENGTH = 80;

/** Texte de comparaison : minuscules, sans accents, sans ponctuation ni espaces doublés. */
export function ideaKey(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Titre propre : espaces simplifiés, puce de début retirée, première lettre en majuscule, coupé à 80 signes. */
export function cleanIdeaTitle(raw: string): string {
  const text = raw
    .replace(/^\s*(?:[-*•·–—]|\d+[.)])\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, IDEA_MAX_LENGTH)
    .trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

/** Découpe un texte en envies (une par ligne, ou séparées par « ; »), sans doublon ni ligne vide. */
export function parseIdeas(text: string): string[] {
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const part of text.split(/[\n;•]+/)) {
    const title = cleanIdeaTitle(part);
    const key = ideaKey(title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    titles.push(title);
  }
  return titles;
}

// Mots qui disent « dehors » ou « à l'abri ». Comparés sur `ideaKey` (sans accents), mots entiers (pluriel admis).
const OUTDOOR_WORDS = [
  'plage', 'baignade', 'nager', 'mer', 'lac', 'riviere', 'kayak', 'canoe', 'paddle', 'surf', 'plongee', 'snorkel',
  'bateau', 'croisiere', 'voile', 'randonnee', 'rando', 'balade', 'promenade', 'marche', 'trek', 'velo', 'vtt',
  'trottinette', 'parc', 'jardin', 'foret', 'montagne', 'sommet', 'falaise', 'cascade', 'grotte', 'coucher de soleil',
  'lever de soleil', 'panorama', 'belvedere', 'point de vue', 'pique nique', 'picnic', 'terrasse', 'rooftop',
  'golf', 'ski', 'luge', 'zoo', 'escalade', 'parapente', 'camping', 'festival en plein air', 'plein air', 'quartier',
  'street art', 'tour de la ville', 'visite a pied', 'feu d artifice', 'pont', 'port',
];
const INDOOR_WORDS = [
  'musee', 'expo', 'exposition', 'galerie', 'cinema', 'theatre', 'opera', 'concert', 'spectacle', 'cabaret',
  'restaurant', 'resto', 'diner', 'dejeuner', 'brunch', 'cafe', 'bar', 'cocktail', 'degustation', 'cours de cuisine',
  'spa', 'hammam', 'massage', 'bain', 'piscine couverte', 'shopping', 'boutique', 'magasin', 'centre commercial',
  'escape game', 'bowling', 'aquarium', 'eglise', 'cathedrale', 'basilique', 'chateau', 'palais', 'bibliotheque',
  'casino', 'karaoke', 'boite', 'club', 'patinoire',
];

// Envies qui se font à table : elles prennent la place d'un déjeuner ou d'un dîner, pas d'une visite.
const MEAL_WORDS = [
  'manger', 'restaurant', 'resto', 'diner', 'dejeuner', 'brunch', 'fruits de mer', 'poisson', 'pizza', 'pates',
  'tapas', 'sushi', 'ramen', 'trattoria', 'osteria', 'brasserie', 'bouchon', 'taverne', 'gastronomie',
  'gastronomique', 'etoile', 'specialite', 'cuisine locale', 'plat typique', 'street food', 'food',
];

function hasWord(key: string, word: string): boolean {
  return new RegExp(`(^| )${word}[sx]?( |$)`).test(key);
}

/**
 * `true` si l'envie se fait dehors, `false` si elle se fait à l'abri, `null` si on ne sait pas (ou si
 * le texte dit les deux : « Bar en terrasse »).
 */
export function guessOutdoor(title: string): boolean | null {
  // « Fruits de mer », « Dîner en terrasse » : un repas, ni dehors ni dedans pour la météo.
  if (isMealIdea(title)) return null;
  const key = ideaKey(title);
  const outside = OUTDOOR_WORDS.some((word) => hasWord(key, word));
  const inside = INDOOR_WORDS.some((word) => hasWord(key, word));
  if (outside === inside) return null;
  return outside;
}

/** L'envie se fait à table (« Fruits de mer », « Manger une pizza ») : elle remplit un repas du programme. */
export function isMealIdea(title: string): boolean {
  const key = ideaKey(title);
  return MEAL_WORDS.some((word) => hasWord(key, word));
}

/** Nouvelle envie à partir d'un titre déjà nettoyé. */
export function makeIdea(title: string, addedAt: ISODateTime): WishIdea {
  const clean = cleanIdeaTitle(title);
  return { key: ideaKey(clean), title: clean, outdoor: guessOutdoor(clean), addedAt };
}
