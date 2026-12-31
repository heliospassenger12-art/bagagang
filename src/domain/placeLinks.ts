/**
 * Le site d'un lieu quand sa fiche ne l'écrit pas : `public/liens/` (`scripts/stay/liens.mjs`). Site officiel de Wikidata (P856),
 * menu et site d'OpenStreetMap, site officiel d'une enseigne. Jamais un lien deviné : sans site connu, une recherche web qui se
 * présente comme une recherche. Fichier PUR.
 */
import { safeWebsite, type Place } from './places';

/** Les liens sont rangés en petits fichiers : une fiche n'en lit qu'un ou deux. */
export const LINK_FILES = 512;

export interface PlaceLinks {
  site: string | null;
  menu: string | null;
}
export const NO_LINKS: PlaceLinks = { site: null, menu: null };

type Linked = Pick<Place, 'id'> & Partial<Pick<Place, 'wikidata' | 'website' | 'menu'>>;

const OSM_ID = /^osm:(node|way|relation)\/(\d+)$/;
const WIKIDATA_ID = /^Q\d+$/;

/** « n123 », « Q42 » : sous quels noms ce lieu peut être rangé, le plus précis d'abord. */
export function linkKeysOf(place: Linked): string[] {
  const osm = OSM_ID.exec(place.id);
  const item = place.wikidata ?? place.id.replace(/^wikidata:/, '');
  return [osm ? `${osm[1]![0]}${osm[2]}` : null, WIKIDATA_ID.test(item) ? item : null].filter((key): key is string => key !== null);
}

/** Le fichier d'une clé : les derniers chiffres du numéro (les numéros d'OpenStreetMap dépassent un milliard : le reste d'une division, pas un masque). */
export const linkFileOf = (key: string): number => Number(key.slice(1)) % LINK_FILES;

/** Ce qu'un fichier dit d'une clé : `["https://site"]`, `["", "https://menu"]`. Tout est relu : seulement des adresses en https. */
export function linksIn(json: unknown, key: string): PlaceLinks {
  const row = typeof json === 'object' && json !== null && Object.hasOwn(json, key) ? (json as Record<string, unknown>)[key] : null;
  return Array.isArray(row) ? { site: safeWebsite(row[0]), menu: safeWebsite(row[1]) } : NO_LINKS;
}

/** Le premier qui sait l'emporte : la fiche, puis les fichiers dans l'ordre. */
export function mergeLinks(first: PlaceLinks, ...others: readonly PlaceLinks[]): PlaceLinks {
  return others.reduce((all, one) => ({ site: all.site ?? one.site, menu: all.menu ?? one.menu }), first);
}

export const ownLinks = (place: Linked): PlaceLinks => ({ site: place.website ?? null, menu: place.menu ?? null });

/** Beaucoup de petits lieux n'ont qu'une page chez un réseau social : le bouton le dit, ce n'est pas « leur site ». */
export function socialPageOf(url: string): 'Facebook' | 'Instagram' | null {
  const host = /^https:\/\/([^/?#]+)/i.exec(url)?.[1]?.toLowerCase() ?? '';
  return /(^|\.)facebook\.com$/.test(host) ? 'Facebook' : /(^|\.)instagram\.com$/.test(host) ? 'Instagram' : null;
}

/** Le nom d'une enseigne, tel qu'il est rangé dans `liens/enseignes.json`. */
export const brandKeyOf = (brand: string | null | undefined): string => (brand ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Les mots de la recherche web : le nom, et la ville pour ne pas tomber sur un homonyme. Rien d'autre ne part. */
export function placeSearchQuery(place: Pick<Place, 'name' | 'address'>, city: string): string {
  const name = place.name.trim();
  const where = city.trim() || (place.address.split(',').pop() ?? '').trim();
  return !where || name.toLowerCase().includes(where.toLowerCase()) ? name : `${name} ${where}`;
}
