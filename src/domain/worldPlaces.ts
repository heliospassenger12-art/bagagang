/**
 * « On va où ? » : un endroit du monde trouvé par son nom (ville, région, pays, île, montagne).
 *
 * Le service (Open-Meteo, base GeoNames) ne reçoit que le mot tapé. On ne garde que ce qu'il
 * écrit : un nom, un pays, un point. Tout ce qui est bizarre est écarté.
 */
import { isValidTimeZone } from './dates';
import { normalizeDestination } from './destinations';
import type { TimeZone } from './types';

/** Ce que l'endroit est : règle la hauteur d'où on le regarde. */
export type WorldPlaceKind = 'country' | 'region' | 'city' | 'nature';

export interface WorldPlace {
  id: string;
  name: string;
  /** Région et pays, pour ne pas confondre deux villes du même nom. */
  detail: string;
  lon: number;
  lat: number;
  kind: WorldPlaceKind;
  /** Son fuseau horaire, si le service le donne. */
  timezone?: TimeZone;
}

function kindOf(code: string): WorldPlaceKind | null {
  if (/^PCL|^TERR/.test(code)) return 'country';
  if (/^ADM[12]$|^RGN/.test(code)) return 'region';
  if (/^PPL(?!Q|H|W)/.test(code)) return 'city';
  if (/^(ISL|ISLS|MT|MTS|VLC|LK|BCH|PRK|BAY|PEN|CAPE|VAL|GLCR|FLLS|DSRT)$/.test(code)) return 'nature';
  return null;
}

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/**
 * Remet en forme la réponse du service ; une ligne incomplète ou d'un genre inconnu est écartée. `isOurs` : une ville de
 * l'app passe devant ses homonymes (Brest en Bretagne avant Brest en Biélorussie, plus peuplée).
 */
export function sanitizeWorldPlaces(json: unknown, limit = 6, isOurs: (name: string, country: string) => boolean = () => false): WorldPlace[] {
  const rows = (json as { results?: unknown } | null)?.results;
  if (!Array.isArray(rows)) return [];
  const out: WorldPlace[] = [];
  const ours: WorldPlace[] = [];
  const seen = new Set<string>();
  for (const row of rows as Record<string, unknown>[]) {
    const name = text(row?.name, 80);
    const kind = kindOf(text(row?.feature_code, 8));
    const { latitude: lat, longitude: lon } = row ?? {};
    if (!name || !kind || typeof lat !== 'number' || typeof lon !== 'number' || Math.abs(lat) > 85 || Math.abs(lon) > 180) continue;
    const detail = kind === 'country' ? '' : [text(row.admin1, 60), text(row.country, 60)].filter((part) => part && part !== name).join(', ');
    const twin = `${normalizeDestination(name)}|${detail}`;
    if (seen.has(twin)) continue;
    seen.add(twin);
    const timezone = text(row.timezone, 60);
    const place: WorldPlace = { id: `world:${String(row.id ?? twin)}`, name, detail, lon, lat, kind, ...(timezone && isValidTimeZone(timezone) ? { timezone } : null) };
    if (kind === 'city' && ours.length === 0 && isOurs(name, text(row.country_code, 2))) ours.push(place);
    else out.push(place);
  }
  return [...ours, ...out].slice(0, limit);
}

/** D'où regarder l'endroit : un pays de haut, une ville au ras des toits. */
export function viewOfPlace(kind: WorldPlaceKind): { zoom: number; pitch: number } {
  if (kind === 'country') return { zoom: 4.6, pitch: 0 };
  if (kind === 'region') return { zoom: 7.4, pitch: 0 };
  if (kind === 'nature') return { zoom: 12.4, pitch: 60 };
  return { zoom: 15.3, pitch: 66 };
}
