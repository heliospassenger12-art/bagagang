/**
 * Partenaires et réservations : logique PURE, testée dans partners.test.ts.
 *
 * Principe (voir docs/legal/MONETISATION-ET-REGLES.md) : tout reste gratuit pour l'utilisateur ; BagaGang
 * peut recevoir une commission quand un groupe réserve chez un partenaire, SANS changer le prix payé.
 *
 * Règles que ce fichier garantit :
 * 1. Un lien n'est « partenaire » que si un programme est réellement signé (`tracking` renseigné) :
 *    sinon c'est un lien neutre, sans mention et sans commission.
 * 2. Le classement des lieux (`rankPlaces`, places.ts) ne connaît PAS les partenaires : un partenariat ne
 *    change ni le score, ni l'ordre, ni les étoiles éditoriales.
 * 3. Un lieu partenaire (`PlacePartnership`) n'est mis en avant qu'À PART (un seul encart, marqué
 *    « Partenaire »), et seulement s'il correspond déjà aux filtres et aux goûts du groupe.
 * 4. Aucune donnée personnelle dans les liens : seulement le nom du lieu et la ville.
 */
import { isDailyKind, isShopKind, MEAL_KINDS, type Place, type PlaceKind, type RankedPlace } from './places';
import type { ISODate } from './types';

// ---------------------------------------------------------------------------
// Programmes partenaires (sites de réservation)
// ---------------------------------------------------------------------------

export type PartnerCategory = 'activities' | 'restaurants' | 'lodging' | 'transport' | 'esim' | 'insurance';

/**
 * Suivi de la commission, fourni par le programme une fois le contrat signé :
 * - `param` : un paramètre ajouté au lien (`?partner_id=XXXX`) ;
 * - `wrap` : le lien passe par l'adresse de la plateforme d'affiliation (`{url}` = lien d'origine encodé).
 */
export type PartnerTracking =
  | { type: 'param'; param: string; value: string }
  | { type: 'wrap'; template: string };

export interface PartnerProgram {
  id: string;
  /** Nom affiché à côté de la mention « Partenaire ». */
  name: string;
  category: PartnerCategory;
  /** Sites couverts (sans `www.`) : un lien de transport vers l'un d'eux devient un lien partenaire. */
  hosts: string[];
  /** Recherche sur le site du partenaire, `{query}` = « nom du lieu + ville » encodé. */
  searchUrl?: string;
  /** `null` tant qu'aucun contrat n'est signé : le programme est alors totalement inactif. */
  tracking: PartnerTracking | null;
}

/** Vrai seulement si le programme a un suivi complet (contrat signé, identifiant reçu). */
export function isActiveProgram(program: PartnerProgram): boolean {
  const tracking = program.tracking;
  if (!tracking) return false;
  if (tracking.type === 'param') return tracking.param.trim() !== '' && tracking.value.trim() !== '';
  return tracking.template.includes('{url}') && isHttpsUrl(tracking.template.replace('{url}', 'x'));
}

/** Lien sûr : https, un nom de domaine, pas d'espace. */
export function isHttpsUrl(url: string | null | undefined): url is string {
  return typeof url === 'string' && /^https:\/\/[^\s/?#]+\.[^\s]+$/i.test(url);
}

/** Nom de domaine d'un lien, en minuscules, sans `www.` (`null` si le lien n'est pas en https). */
export function hostOf(url: string): string | null {
  const match = /^https:\/\/([^/?#:\s]+)/i.exec(url);
  if (!match) return null;
  return match[1].toLowerCase().replace(/^www\./, '');
}

/** Ajoute le suivi d'un programme à un lien (avant l'éventuel `#ancre`). */
export function withTracking(url: string, tracking: PartnerTracking): string {
  if (tracking.type === 'wrap') return tracking.template.replace('{url}', encodeURIComponent(url));
  const hashAt = url.indexOf('#');
  const base = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const hash = hashAt >= 0 ? url.slice(hashAt) : '';
  const separator = base.includes('?') ? (base.endsWith('?') || base.endsWith('&') ? '' : '&') : '?';
  return `${base}${separator}${encodeURIComponent(tracking.param)}=${encodeURIComponent(tracking.value)}${hash}`;
}

/** Un lien à ouvrir, et le partenaire concerné (`null` : lien neutre, aucune commission). */
export interface BookingLink {
  url: string;
  partner: PartnerProgram | null;
}

// ---------------------------------------------------------------------------
// Réserver un lieu
// ---------------------------------------------------------------------------

/** Lieux où il n'y a, en général, rien à réserver (sauf si la fiche dit « réservation conseillée »). */
const OPEN_AIR_KINDS: readonly PlaceKind[] = ['park', 'viewpoint', 'neighborhood', 'beach', 'church', 'market', 'shopping'];
/** Où l'on réserve une table plutôt qu'un billet. */
const TABLE_KINDS: readonly PlaceKind[] = [...MEAL_KINDS, 'bar'];

/** Ce qu'on réserve pour ce lieu, ou `null` s'il n'y a rien à réserver (lieu gratuit, en plein air, glacier…). */
export function bookingCategoryFor(place: Place): Extract<PartnerCategory, 'activities' | 'restaurants'> | null {
  // Supermarché, boulangerie, pharmacie : rien à réserver.
  if (isDailyKind(place.kind) || isShopKind(place.kind)) return null;
  if (TABLE_KINDS.includes(place.kind)) return 'restaurants';
  if (place.kind === 'gelateria' || place.kind === 'cafe') return place.bookingAdvised ? 'restaurants' : null;
  if (place.bookingAdvised) return 'activities';
  if (place.price === 0) return null;
  if (OPEN_AIR_KINDS.includes(place.kind)) return null;
  return 'activities';
}

/** Recherche neutre sur le web, sans aucun partenaire. */
export function neutralSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query.trim())}`;
}

/**
 * Lien « Réserver » d'un lieu. `cityName` : ville du voyage ; `searchHint` : mot ajouté à la recherche
 * neutre (« billets », « réserver une table »), fourni par l'écran (textes traduits).
 * Un programme ACTIF de la bonne catégorie est utilisé s'il existe ; sinon, une recherche neutre.
 */
export function placeBookingLink(
  place: Place,
  cityName: string,
  programs: readonly PartnerProgram[],
  searchHint: { activities: string; restaurants: string },
): BookingLink | null {
  const category = bookingCategoryFor(place);
  if (!category) return null;
  const query = [place.name, cityName].map((part) => part.trim()).filter(Boolean).join(' ');
  const program = programs.find((item) => item.category === category && item.searchUrl && isActiveProgram(item));
  if (program?.searchUrl && program.tracking) {
    const url = withTracking(program.searchUrl.replace('{query}', encodeURIComponent(query)), program.tracking);
    if (isHttpsUrl(url)) return { url, partner: program };
  }
  return { url: neutralSearchUrl(`${query} ${searchHint[category]}`), partner: null };
}

// ---------------------------------------------------------------------------
// Liens de transport (« Comment se déplacer ici ? »)
// ---------------------------------------------------------------------------

/**
 * Lien du site officiel d'un transport : inchangé, sauf si son site appartient à un programme ACTIF
 * (il reçoit alors le suivi du programme, et l'écran affiche « Partenaire »).
 */
export function transportLink(url: string, programs: readonly PartnerProgram[]): BookingLink {
  const host = hostOf(url);
  const program = host ? programs.find((item) => isActiveProgram(item) && item.hosts.includes(host)) : undefined;
  if (!program?.tracking) return { url, partner: null };
  const tracked = withTracking(url, program.tracking);
  return isHttpsUrl(tracked) ? { url: tracked, partner: program } : { url, partner: null };
}

// ---------------------------------------------------------------------------
// Lieux partenaires (un restaurant, une activité qui paie pour être mis en avant)
// ---------------------------------------------------------------------------

/** Un contrat de mise en avant signé avec un lieu, sur une période. */
export interface PlacePartnership {
  placeId: string;
  /** Raison sociale du partenaire (affichée dans l'explication « Partenaire »). */
  partnerName: string;
  /** Premier et dernier jour inclus (`YYYY-MM-DD`). */
  start: ISODate;
  end: ISODate;
}

/** Contrat en cours à la date donnée (bornes incluses). */
export function isPartnershipActive(partnership: PlacePartnership, today: ISODate): boolean {
  return partnership.start <= today && today <= partnership.end;
}

/**
 * L'encart « Partenaire » de la liste des suggestions : AU PLUS un lieu, choisi PARMI les suggestions
 * déjà retenues (mêmes filtres de rayon, de thème et de type), qui plaît à au moins une personne du
 * groupe quand des goûts sont renseignés. La liste des suggestions, elle, n'est pas modifiée.
 */
export function featuredPartnerPlace(
  ranked: readonly RankedPlace[],
  partnerships: readonly PlacePartnership[],
  today: ISODate,
  groupHasTastes: boolean,
): { ranked: RankedPlace; partnership: PlacePartnership } | null {
  const active = partnerships.filter((item) => isPartnershipActive(item, today));
  if (active.length === 0) return null;
  for (const entry of ranked) {
    if (groupHasTastes && entry.likedBy.length === 0) continue;
    const partnership = active.find((item) => item.placeId === entry.place.id);
    if (partnership) return { ranked: entry, partnership };
  }
  return null;
}
