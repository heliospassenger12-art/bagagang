/**
 * Plans des réseaux fixes d'une ville (métro, tram, bus, bateau…), téléchargés depuis OpenStreetMap et gardées sur le
 * téléphone : elles se relisent ensuite sans réseau. Données publiques (rien de personnel) : seul le
 * centre de la VILLE part, jamais un logement.
 * Aucune fonction ne lève d'erreur : l'écran reçoit un statut à expliquer.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { debouncedStorage } from '@/data/storage';
import type { GeoPoint } from '@/domain/itinerary';
import {
  BUS_MODES,
  BUS_RADIUS_KM,
  RAIL_MODES,
  sanitizeTransitLines,
  TRANSIT_RADIUS_KM,
  transitKey,
  transitLinesFromOverpass,
  transitLinesQuery,
  type TransitLine,
} from '@/domain/transitLines';

import { askOverpassWith, defaultOsmFetcher, type Fetcher } from './discoverOsm';

/** Villes gardées (les plus anciennes sont oubliées). */
const MAX_CITIES = 5;

export interface TransitEntry {
  fetchedAt: string;
  lines: TransitLine[];
  /** Les bus n'ont pas pu être lus (serveur occupé) : à redemander. */
  busMissing?: boolean;
}

interface TransitState {
  entries: Record<string, TransitEntry>;
}

function sanitize(value: unknown): TransitState {
  const entries: Record<string, TransitEntry> = {};
  const source = (value as { entries?: unknown } | null)?.entries;
  if (source && typeof source === 'object') {
    for (const [key, raw] of Object.entries(source as Record<string, unknown>)) {
      const entry = raw as { fetchedAt?: unknown; lines?: unknown } | null;
      if (entry && typeof entry.fetchedAt === 'string') entries[key] = { fetchedAt: entry.fetchedAt, lines: sanitizeTransitLines(entry.lines), ...((raw as { busMissing?: unknown }).busMissing === true ? { busMissing: true } : {}) };
    }
  }
  return { entries };
}

export const useTransitLines = create<TransitState>()(
  persist(() => ({ entries: {} }) as TransitState, {
    name: 'escale.transit-lines.v2',
    version: 1,
    storage: createJSONStorage(() => debouncedStorage),
    merge: (persisted) => sanitize(persisted),
  }),
);

/** Ce qui est gardé pour ce centre, ou `null`. */
export function storedTransitLines(state: TransitState, center: GeoPoint | null): TransitEntry | null {
  const key = center ? transitKey(center) : null;
  return key ? (state.entries[key] ?? null) : null;
}

export type TransitDownload = 'ok' | 'offline' | 'error';

/** Dernier essai automatique par ville (le temps que l'app reste ouverte) : pas d'acharnement sur un serveur en panne. */
const lastAuto = new Map<string, number>();
const AUTO_PAUSE_MS = 10 * 60_000;

/**
 * Avec le catalogue du séjour : télécharge les plans des villes qui n'en ont pas encore, l'une après
 * l'autre. Silencieux : un échec sera retenté plus tard, ou à la main depuis Transports.
 */
export async function downloadMissingTransitLines(centers: readonly GeoPoint[], fetcher: Fetcher | undefined = defaultOsmFetcher(), nowMs: number = Date.now()): Promise<void> {
  for (const center of centers) {
    const key = transitKey(center);
    if (!key || useTransitLines.getState().entries[key]) continue;
    if (nowMs - (lastAuto.get(key) ?? -AUTO_PAUSE_MS) < AUTO_PAUSE_MS) continue;
    lastAuto.set(key, nowMs);
    await downloadTransitLines(center, fetcher);
  }
}

/** Télécharge les lignes autour du centre et les garde. Un échec ne touche pas à ce qui est déjà gardé. */
export async function downloadTransitLines(center: GeoPoint, fetcher: Fetcher | undefined = defaultOsmFetcher(), now: () => Date = () => new Date()): Promise<TransitDownload> {
  const key = transitKey(center);
  if (!key || !fetcher) return 'offline';
  const rail = await askOverpassWith(fetcher, transitLinesQuery(center, RAIL_MODES, TRANSIT_RADIUS_KM), transitLinesFromOverpass);
  if (rail === 'offline' || rail === 'error') return rail;
  // Les bus à part : s'ils échouent, on garde quand même le reste (et les anciens bus, s'il y en avait).
  const bus = await askOverpassWith(fetcher, transitLinesQuery(center, BUS_MODES, BUS_RADIUS_KM), transitLinesFromOverpass);
  const busMissing = bus === 'offline' || bus === 'error';
  useTransitLines.setState((state) => {
    const oldBus = (state.entries[key]?.lines ?? []).filter((line) => BUS_MODES.includes(line.mode));
    // Chaque réponse ne compte que pour ses modes : jamais deux fois la même ligne.
    const lines = sanitizeTransitLines([...rail.filter((line) => RAIL_MODES.includes(line.mode)), ...(busMissing ? oldBus : bus.filter((line) => BUS_MODES.includes(line.mode)))]);
    const entries = { ...state.entries, [key]: { fetchedAt: now().toISOString(), lines, ...(busMissing && oldBus.length === 0 ? { busMissing: true } : {}) } };
    const keys = Object.keys(entries).sort((a, b) => entries[b]!.fetchedAt.localeCompare(entries[a]!.fetchedAt));
    for (const old of keys.slice(MAX_CITIES)) delete entries[old];
    return { entries };
  });
  return 'ok';
}
