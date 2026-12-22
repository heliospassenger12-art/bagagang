/**
 * Lignes de métro, de tram et de train léger autour d'une ville, lues dans OpenStreetMap
 * (relations « route »). Logique pure : la demande et la lecture de la réponse.
 *
 * OpenStreetMap donne le numéro, les terminus, le réseau et la couleur d'une ligne : ni horaires,
 * ni prix, ni perturbations. Rien n'est complété ni deviné.
 */
import { isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';

export const TRANSIT_MODES = ['subway', 'light_rail', 'tram'] as const;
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
}

/** Rayon de recherche autour du centre de la ville. */
export const TRANSIT_RADIUS_KM = 15;
/** Lignes gardées au plus pour une ville. */
export const MAX_TRANSIT_LINES = 150;
const MAX_TEXT = 80;

/** Demande Overpass : seulement les étiquettes des lignes (pas leur tracé : réponse légère). */
export function transitLinesQuery(center: GeoPoint, radiusKm: number = TRANSIT_RADIUS_KM): string {
  const meters = Math.round(Math.min(30, Math.max(1, radiusKm)) * 1000);
  const lat = center.latitude.toFixed(3);
  const lon = center.longitude.toFixed(3);
  return `[out:json][timeout:20];relation["type"="route"]["route"~"^(subway|light_rail|tram)$"](around:${meters},${lat},${lon});out tags 600;`;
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

/** Remet une ligne en forme ; `null` si elle n'a ni numéro ni nom. */
export function sanitizeTransitLine(raw: unknown): TransitLine | null {
  const source = (raw ?? {}) as Record<string, unknown>;
  const mode = modeOf(source.mode);
  const ref = text(source.ref).slice(0, 12);
  const name = text(source.name);
  if (!mode || (!ref && !name)) return null;
  return { mode, ref, name, from: text(source.from), to: text(source.to), network: text(source.network), colour: colourOf(source.colour) };
}

export function sanitizeTransitLines(raw: unknown): TransitLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeTransitLine).filter((line): line is TransitLine => line !== null).slice(0, MAX_TRANSIT_LINES);
}

const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });

/**
 * Lit la réponse d'Overpass. Les deux sens d'une même ligne (deux relations) ne font qu'une ligne ;
 * triées par mode (métro, train léger, tram) puis par numéro.
 */
export function transitLinesFromOverpass(json: unknown): TransitLine[] {
  const elements = (json as { elements?: unknown } | null)?.elements;
  if (!Array.isArray(elements)) return [];
  const byKey = new Map<string, TransitLine>();
  for (const element of elements) {
    const tags = (element as { tags?: Record<string, unknown> } | null)?.tags;
    if (!tags || typeof tags !== 'object') continue;
    const line = sanitizeTransitLine({ mode: tags.route, ref: tags.ref, name: tags.name, from: tags.from, to: tags.to, network: tags.network, colour: tags.colour });
    if (!line) continue;
    const key = `${line.mode}|${line.network.toLowerCase()}|${(line.ref || line.name).toLowerCase()}`;
    const known = byKey.get(key);
    if (!known) byKey.set(key, line);
    else if (!known.colour && line.colour) known.colour = line.colour;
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

/** Clé de rangement : le même centre pour deux voyages dans la même ville. */
export function transitKey(center: GeoPoint): string | null {
  if (!isValidLatitude(center.latitude) || !isValidLongitude(center.longitude)) return null;
  return `${center.latitude.toFixed(2)},${center.longitude.toFixed(2)}`;
}
