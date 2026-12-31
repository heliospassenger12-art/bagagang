/**
 * Prépare les morceaux de ville à part, pour que la carte reste fluide pendant ce temps.
 *
 * Reçoit `{ id, level, tile, streets }`, télécharge les tuiles utiles (IGN en France, OpenFreeMap
 * partout) et renvoie les triangles. `{ cancel: id }` abandonne une demande.
 */
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';

import { buildCity, builtArea, greenMask, readIgn, readOsm, tileCenter, unitsPerMetre, windowFor, type TileRef } from './build';
import { inFrance } from './france';

export interface CityOrder {
  id: string;
  level: 'near' | 'far';
  tile: TileRef;
  /** Adresse des tuiles OpenFreeMap (`{z}/{x}/{y}`). */
  streets: string;
}

export interface CityReply {
  id: string;
  /** Rien à dessiner ici (mer, campagne) ou téléchargement impossible (`failed`). */
  empty?: boolean;
  failed?: boolean;
  vertices?: ArrayBuffer;
  indices?: Uint32Array<ArrayBuffer>;
  cells?: Uint32Array<ArrayBuffer>;
  boxes?: Int32Array<ArrayBuffer>;
  trees?: Uint8Array<ArrayBuffer>;
  buildings?: number;
  source?: 'ign' | 'osm';
}

const IGN = 'https://data.geopf.fr/tms/1.0.0/PLAN.IGN/{z}/{x}/{y}.pbf';
/** Au-delà, la tuile est perdue : celle de l'IGN laisse sa place au dessin d'OpenStreetMap, l'autre sera redemandée. */
const TILE_MS = 20000;
const running = new Map<string, AbortController>();
/** Dernières tuiles lues : quatre morceaux de ville partagent la même tuile OpenFreeMap. */
const recent = new Map<string, Promise<VectorTile | null>>();

const address = (template: string, { z, x, y }: TileRef) => template.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));

function load(template: string, tile: TileRef): Promise<VectorTile | null> {
  const url = address(template, tile);
  const known = recent.get(url);
  if (known) {
    recent.delete(url);
    recent.set(url, known);
    return known;
  }
  const reading = (async () => {
    const answer = await fetch(url, { signal: AbortSignal.timeout?.(TILE_MS) });
    if (answer.status === 404 || answer.status === 204) return null;
    if (!answer.ok) throw new Error(`tuile ${answer.status}`);
    const bytes = await answer.arrayBuffer();
    return bytes.byteLength ? new VectorTile(new PbfReader(new Uint8Array(bytes))) : null;
  })();
  recent.set(url, reading);
  reading.catch(() => recent.delete(url));
  if (recent.size > 14) recent.delete(recent.keys().next().value!);
  return reading;
}

const parent = ({ z, x, y }: TileRef, zoom: number): TileRef => (z <= zoom ? { z, x, y } : { z: zoom, x: x >> (z - zoom), y: y >> (z - zoom) });

async function build(order: CityOrder): Promise<CityReply> {
  const { id, level, tile, streets } = order;
  const french = inFrance(...tileCenter(tile));
  const scale = unitsPerMetre(tile);
  const osmRef = parent(tile, 14);
  // L'IGN (hauteurs mesurées) seulement de près : vues de loin, ses tuiles sont incomplètes.
  const [ign, osm] = await Promise.all([french && level === 'near' ? load(IGN, tile).catch(() => null) : null, load(streets, osmRef)]);
  if (running.get(id)?.signal.aborted) return { id, failed: true };
  const osmWindow = windowFor(osmRef, tile, 4096, 64);
  const ignWindow = windowFor(tile, tile, 4096, 80);
  const fromIgn = ign ? readIgn(ign, ignWindow) : null;
  const fromOsm = osm ? readOsm(osm, osmWindow) : null;
  // À la frontière, l'IGN s'arrête à la France : on garde alors la source la plus complète.
  const useIgn = !!fromIgn?.footprints.length && (!fromOsm || builtArea(fromIgn.footprints, scale) > 0.62 * builtArea(fromOsm, scale));
  const footprints = useIgn ? fromIgn.footprints : (fromOsm ?? []);
  const mask = level === 'near' && osm ? greenMask(osm, osmWindow, ign ? { tile: ign, window: ignWindow } : null, footprints, scale) : null;
  const piece = buildCity({ tile, level, footprints, steeples: useIgn ? fromIgn.steeples : [], margins: useIgn ? ignWindow.margins : osmWindow.margins, mask });
  if (!piece.indices.length && !piece.trees.length) return { id, empty: true };
  return { id, vertices: piece.vertices, indices: piece.indices, cells: piece.cells, boxes: piece.boxes, trees: piece.trees, buildings: piece.buildings, source: useIgn ? 'ign' : 'osm' };
}

self.onmessage = (event: MessageEvent<CityOrder | { cancel: string }>) => {
  const { data } = event;
  if ('cancel' in data) {
    running.get(data.cancel)?.abort();
    return;
  }
  const control = new AbortController();
  running.set(data.id, control);
  build(data)
    .catch((): CityReply => ({ id: data.id, failed: true }))
    .then((reply) => {
      running.delete(data.id);
      if (control.signal.aborted) return;
      const moved = [reply.vertices, reply.indices?.buffer, reply.cells?.buffer, reply.boxes?.buffer, reply.trees?.buffer].filter((part): part is ArrayBuffer => !!part);
      (self as unknown as Worker).postMessage(reply, moved);
    });
};
