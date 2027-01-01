/**
 * Remplir le globe là où l'on regarde : ses étages (`public/globe/`) de loin, les fichiers des voyages de près. Tout est posé avec le
 * site ; les noms des cases lues disent seulement quelle région est à l'écran, rien n'est demandé à un tiers.
 */
import { closeWeight, FILL_TIERS, fillTiles, inView, onGlobe, readFill, spreadOut, type FillFile, type FillTown, type FillView } from '@/domain/globeFill';
import { FAMILY_OF_KIND, type PlaceFamily } from '@/domain/globe';
import type { GeoPoint } from '@/domain/itinerary';
import { mergePlaces, type Place } from '@/domain/places';
import { tilesAround } from '@/domain/sights';

import { readOpen, siteFile } from './openFiles';
import { findSight, loadSights, useSightStore } from './sights';
import { siteCorner } from './siteCatalog';

const WAIT_MS = 20_000;
/** Assez pour revenir en arrière sans relire. */
const KEPT = 60;
const files = new Map<string, Promise<FillFile | null>>();
const NOTHING: FillFile = { places: [], towns: [] };

function file(name: string): Promise<FillFile | null> {
  const url = siteFile(`globe/${name}.json`);
  const job = files.get(name) ?? (url ? readOpen<FillFile | null>(url, WAIT_MS, 'default', async (answer) => readFill(await answer.json()), undefined, NOTHING) : Promise.resolve(null));
  files.delete(name);
  files.set(name, job);
  for (const old of files.keys()) {
    if (files.size <= KEPT) break;
    // La Terre entière sert à chaque retour.
    if (old !== '0') files.delete(old);
  }
  void job.then((found) => {
    // Sans réseau : on redemandera.
    if (!found && files.get(name) === job) files.delete(name);
  });
  return job;
}

/** Les lieux et les villes d'un étage dans cette vue. */
export async function fillFar(tier: number, view: FillView): Promise<FillFile> {
  const read = (await Promise.all(fillTiles(tier, view).map(file))).filter((one): one is FillFile => one !== null);
  if (FILL_TIERS[tier].tile === 0) return read[0] ?? NOTHING;
  return {
    places: read.flatMap(({ places }) => places.filter(({ place }) => inView(view, place))),
    towns: read.flatMap(({ towns }) => towns.filter((town) => inView(view, town))),
  };
}

const MOST_NEAR = 420;
/** De près : ce que les voyages connaissent ici, réparti sur toute la vue. `tables` : les restos aussi. `first` : les lieux de nos guides, gardés tels quels. */
export async function fillNear(view: FillView, family: PlaceFamily | null, tables: boolean, first: readonly Place[]): Promise<Place[]> {
  const point = { latitude: view.lat, longitude: view.lon };
  const km = Math.max(view.dLat, view.dLon * Math.cos((view.lat * Math.PI) / 180)) * 111;
  const tiles = tilesAround(point, km);
  const [corner] = await Promise.all([siteCorner(point, km, tables), ...tiles.map(loadSights)]);
  const { byTile } = useSightStore.getState();
  const wanted = (place: Place) => onGlobe(place.kind) && inView(view, place) && (!family || FAMILY_OF_KIND[place.kind] === family);
  const known = tiles.flatMap((tile) => (byTile[tile] ?? []).map(({ place }) => place)).filter(wanted);
  const all = [...mergePlaces(first.filter(wanted), known), ...corner.filter(wanted)];
  const spread = spreadOut(all.map((place) => ({ place, weight: closeWeight(place), lat: place.latitude, lon: place.longitude })), view, 10, family ? 8 : 5, MOST_NEAR);
  return mergePlaces(spread.map(({ place }) => place), []);
}

/** Le lieu touché, avec ce que sa fiche sait de plus (photo et son auteur, renommée, site). Le même s'il n'y a rien de plus. */
export async function fillDetails(place: Place): Promise<Place> {
  const point = { latitude: place.latitude, longitude: place.longitude };
  if (place.source === 'catalog') {
    await Promise.all(tilesAround(point, 0.1).map(loadSights));
    return findSight(place.id) ?? place;
  }
  return (await siteCorner(point, 0.1, FAMILY_OF_KIND[place.kind] === 'food')).find(({ id }) => id === place.id) ?? place;
}

/** La ville la plus proche, parmi celles que le globe connaît : « à Essaouira » pour une plage. */
export async function townBeside(place: GeoPoint, mostKm = 40): Promise<FillTown | null> {
  const tier = FILL_TIERS.length - 1;
  const shrink = Math.max(0.15, Math.cos((place.latitude * Math.PI) / 180));
  const reach = mostKm / 111;
  const { towns } = await fillFar(tier, { lat: place.latitude, lon: place.longitude, dLat: reach, dLon: reach / shrink });
  const away = (town: FillTown) => Math.hypot(town.latitude - place.latitude, (town.longitude - place.longitude) * shrink);
  return towns.reduce<FillTown | null>((best, town) => (best && away(best) <= away(town) ? best : town), null);
}
