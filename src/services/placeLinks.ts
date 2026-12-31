/** Le site et le menu d'un lieu, lus à l'ouverture de sa fiche dans `public/liens/` : rien n'est demandé à un tiers. */
import type { GeoPoint } from '@/domain/itinerary';
import { brandKeyOf, linkFileOf, linkKeysOf, linksIn, mergeLinks, NO_LINKS, ownLinks, type PlaceLinks } from '@/domain/placeLinks';
import { safeWebsite, type Place } from '@/domain/places';

import { readOpen, siteFile } from './openFiles';
import { siteAround } from './siteCatalog';

const WAIT_MS = 10_000;
/** Un petit fichier absent veut dire « rien ici » ; `null` : pas de réponse, on réessaiera. */
const NOTHING: unknown = {};
const files = new Map<string, Promise<unknown>>();

async function file(name: string): Promise<unknown> {
  const url = siteFile(`liens/${name}.json`);
  if (!url) return null;
  const job = files.get(name) ?? readOpen<unknown>(url, WAIT_MS, 'default', (answer) => answer.json(), undefined, NOTHING);
  files.set(name, job);
  const found = await job;
  if (found === null) files.delete(name);
  return found;
}

/** `brand` : le site de l'enseigne, quand ce magasin-là n'a pas le sien. */
export interface FoundLinks extends PlaceLinks {
  brand: string | null;
}

export async function loadPlaceLinks(place: Pick<Place, 'id' | 'wikidata' | 'website' | 'menu' | 'brand'>): Promise<FoundLinks> {
  const found = await Promise.all(linkKeysOf(place).map(async (key) => linksIn(await file(String(linkFileOf(key))), key)));
  const links = mergeLinks(ownLinks(place), ...found, NO_LINKS);
  const brand = links.site ? '' : brandKeyOf(place.brand);
  const brands = brand ? await file('enseignes') : null;
  const site = typeof brands === 'object' && brands !== null && Object.hasOwn(brands, brand) ? safeWebsite((brands as Record<string, unknown>)[brand]) : null;
  return { ...links, brand: site };
}

/** Un lieu que ce téléphone n'a pas chargé (étape du programme, envie d'un ami), retrouvé dans les fichiers du site autour de son point. */
export async function findOnSite(point: GeoPoint, pick: (places: readonly Place[]) => Place | null | undefined, snow = false): Promise<Place | null> {
  return pick(await siteAround(point, snow)) ?? null;
}
