/**
 * Lignes de métro et de tram d'une ville, téléchargées depuis OpenStreetMap et gardées sur le
 * téléphone : elles se relisent ensuite sans réseau. Données publiques (rien de personnel) : seul le
 * centre de la VILLE part, jamais un logement.
 * Aucune fonction ne lève d'erreur : l'écran reçoit un statut à expliquer.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { debouncedStorage } from '@/data/storage';
import type { GeoPoint } from '@/domain/itinerary';
import { sanitizeTransitLines, transitKey, transitLinesFromOverpass, transitLinesQuery, type TransitLine } from '@/domain/transitLines';

import { askOverpassWith, defaultOsmFetcher, type Fetcher } from './discoverOsm';

/** Villes gardées (les plus anciennes sont oubliées). */
const MAX_CITIES = 12;

export interface TransitEntry {
  fetchedAt: string;
  lines: TransitLine[];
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
      if (entry && typeof entry.fetchedAt === 'string') entries[key] = { fetchedAt: entry.fetchedAt, lines: sanitizeTransitLines(entry.lines) };
    }
  }
  return { entries };
}

export const useTransitLines = create<TransitState>()(
  persist(() => ({ entries: {} }) as TransitState, {
    name: 'escale.transit-lines.v1',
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

/** Télécharge les lignes autour du centre et les garde. Un échec ne touche pas à ce qui est déjà gardé. */
export async function downloadTransitLines(center: GeoPoint, fetcher: Fetcher | undefined = defaultOsmFetcher(), now: () => Date = () => new Date()): Promise<TransitDownload> {
  const key = transitKey(center);
  if (!key || !fetcher) return 'offline';
  const answer = await askOverpassWith(fetcher, transitLinesQuery(center), transitLinesFromOverpass);
  if (answer === 'offline' || answer === 'error') return answer;
  useTransitLines.setState((state) => {
    const entries = { ...state.entries, [key]: { fetchedAt: now().toISOString(), lines: answer } };
    const keys = Object.keys(entries).sort((a, b) => entries[b]!.fetchedAt.localeCompare(entries[a]!.fetchedAt));
    for (const old of keys.slice(MAX_CITIES)) delete entries[old];
    return { entries };
  });
  return 'ok';
}
