/**
 * Réseaux fixes autour d'une ville (métro, tram, funiculaire, bus, bateau…), lus dans OpenStreetMap
 * (relations « route »). Logique pure : les demandes et la lecture des réponses.
 *
 * OpenStreetMap donne le numéro, les terminus, le réseau, la couleur d'une ligne et ses arrêts dans
 * l'ordre : c'est le « plan » de la ligne. Ni horaires, ni prix, ni perturbations. Rien n'est deviné.
 */
import { isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';

export const TRANSIT_MODES = ['subway', 'light_rail', 'tram', 'funicular', 'monorail', 'trolleybus', 'bus', 'ferry'] as const;
/** Première demande : tout sauf les bus (réponse légère). */
export const RAIL_MODES: readonly TransitMode[] = ['subway', 'light_rail', 'tram', 'funicular', 'monorail', 'ferry'];
/** Deuxième demande, à part : les bus sont nombreux, leur échec ne doit pas faire perdre le reste. */
export const BUS_MODES: readonly TransitMode[] = ['trolleybus', 'bus'];
export type TransitMode = (typeof TRANSIT_MODES)[number];

export interface TransitLine {
  mode: TransitMode;
  /** Numéro ou lettre (« 1 », « M2 », « T3a »). Vide si la ligne n'a qu'un nom. */
  ref: string;
  name: string;
  /** Terminus, tels qu'écrits dans OpenStreetMap (vides si absents). */
  from: string;
  to: string;
  network: string;
  /** Couleur officielle de la ligne (`#RRGGBB`), si elle est écrite. */
  colour: string | null;
  /** Arrêts dans l'ordre du parcours (un sens), tels qu'écrits dans OpenStreetMap. Vide si absents. */
  stops: string[];
}

/** Rayon de recherche autour du centre de la ville. */
export const TRANSIT_RADIUS_KM = 15;
/** Lignes gardées au plus pour une ville. */
export const MAX_TRANSIT_LINES = 500;
/** Les bus se cherchent moins loin : il y en a beaucoup. */
export const BUS_RADIUS_KM = 10;
/** Arrêts gardés au plus pour une ligne. */
export const MAX_STOPS = 80;
const MAX_TEXT = 80;

/**
 * Demande Overpass : les lignes (étiquettes et liste ordonnée de leurs membres), puis le nom de leurs
 * arrêts. Pas de tracé : la réponse reste raisonnable.
 */
export function transitLinesQuery(center: GeoPoint, modes: readonly TransitMode[] = RAIL_MODES, radiusKm: number = TRANSIT_RADIUS_KM): string {
  const meters = Math.round(Math.min(30, Math.max(1, radiusKm)) * 1000);
  const lat = center.latitude.toFixed(3);
  const lon = center.longitude.toFixed(3);
  return `[out:json][timeout:25];relation["type"="route"]["route"~"^(${modes.join('|')})$"](around:${meters},${lat},${lon})->.r;.r out body 700;node(r.r)["name"];out tags;`;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT) : '';
}

function colourOf(value: unknown): string | null {
  const raw = text(value);
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(raw);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toUpperCase();
  return /^#[0-9a-f]{6}$/i.test(raw) ? raw.toUpperCase() : null;
}

function modeOf(value: unknown): TransitMode | null {
  return (TRANSIT_MODES as readonly string[]).includes(value as string) ? (value as TransitMode) : null;
}

/** Noms d'arrêts propres : textes courts, sans deux fois de suite le même, au plus `MAX_STOPS`. */
function stopsOf(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const stops: string[] = [];
  for (const raw of value) {
    const name = text(raw).slice(0, 60);
    if (name && stops[stops.length - 1] !== name) stops.push(name);
    if (stops.length >= MAX_STOPS) break;
  }
  return stops;
}

/** Remet une ligne en forme ; `null` si elle n'a ni numéro ni nom. */
export function sanitizeTransitLine(raw: unknown): TransitLine | null {
  const source = (raw ?? {}) as Record<string, unknown>;
  const mode = modeOf(source.mode);
  const ref = text(source.ref).slice(0, 12);
  const name = text(source.name);
  if (!mode || (!ref && !name)) return null;
  return { mode, ref, name, from: text(source.from), to: text(source.to), network: text(source.network), colour: colourOf(source.colour), stops: stopsOf(source.stops) };
}

export function sanitizeTransitLines(raw: unknown): TransitLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeTransitLine).filter((line): line is TransitLine => line !== null).slice(0, MAX_TRANSIT_LINES);
}

const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });

/**
 * Lit la réponse d'Overpass. Les deux sens d'une même ligne (deux relations) ne font qu'une ligne
 * (on garde le sens qui a le plus d'arrêts) ; triées par mode puis par numéro.
 */
export function transitLinesFromOverpass(json: unknown): TransitLine[] {
  const elements = (json as { elements?: unknown } | null)?.elements;
  if (!Array.isArray(elements)) return [];
  // Nom de chaque arrêt, par identifiant de point.
  const names = new Map<number, string>();
  for (const element of elements) {
    const node = element as { type?: unknown; id?: unknown; tags?: Record<string, unknown> } | null;
    if (node?.type === 'node' && typeof node.id === 'number' && typeof node.tags?.name === 'string') names.set(node.id, node.tags.name);
  }
  const byKey = new Map<string, TransitLine>();
  for (const element of elements) {
    const relation = element as { type?: unknown; tags?: Record<string, unknown>; members?: unknown } | null;
    const tags = relation?.tags;
    if (relation?.type === 'node' || !tags || typeof tags !== 'object') continue;
    const members = Array.isArray(relation?.members) ? (relation.members as { type?: unknown; ref?: unknown; role?: unknown }[]) : [];
    // Les arrêts sont les points membres dont le rôle commence par « stop » ; à défaut, les quais.
    const named = (role: RegExp) => members.filter((member) => member?.type === 'node' && typeof member.ref === 'number' && role.test(String(member.role ?? ''))).map((member) => names.get(member.ref as number) ?? '');
    const byStop = named(/^stop/);
    const stops = byStop.some(Boolean) ? byStop : named(/^platform/);
    const line = sanitizeTransitLine({ mode: tags.route, ref: tags.ref, name: tags.name, from: tags.from, to: tags.to, network: tags.network, colour: tags.colour, stops });
    // Ni numéro ni arrêt : le plus souvent une ligne disparue, gardée sur la carte pour l'histoire. On ne peut pas la prendre.
    if (!line || (!line.ref && line.stops.length === 0)) continue;
    const key = `${line.mode}|${line.network.toLowerCase()}|${(line.ref || line.name).toLowerCase()}`;
    const known = byKey.get(key);
    if (!known) byKey.set(key, line);
    else {
      if (!known.colour && line.colour) known.colour = line.colour;
      if (line.stops.length > known.stops.length) known.stops = line.stops;
    }
  }
  return [...byKey.values()]
    .sort((a, b) => TRANSIT_MODES.indexOf(a.mode) - TRANSIT_MODES.indexOf(b.mode) || collator.compare(a.ref || a.name, b.ref || b.name))
    .slice(0, MAX_TRANSIT_LINES);
}

/** « Château de Vincennes ↔ La Défense », ou le nom de la ligne si les terminus manquent. */
export function transitLineRoute(line: TransitLine): string {
  // Ligne en boucle : un seul terminus.
  if (line.from && line.to) return line.from === line.to ? line.from : `${line.from} ↔ ${line.to}`;
  if (line.from || line.to) return line.from || line.to;
  return line.name;
}

/** Clé de rangement : le même centre pour deux voyages dans la même ville. `null` : pas de vrai point (0, 0 veut dire « inconnu »). */
export function transitKey(center: GeoPoint): string | null {
  if (center.latitude === 0 && center.longitude === 0) return null;
  if (!isValidLatitude(center.latitude) || !isValidLongitude(center.longitude)) return null;
  return `${center.latitude.toFixed(2)},${center.longitude.toFixed(2)}`;
}
