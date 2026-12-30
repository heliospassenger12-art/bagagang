import { knownDestination } from '@/data/destinations';
import { isZone } from '@/domain/destinations';
import { sanitizeWorldPlaces, type WorldPlace } from '@/domain/worldPlaces';

/** Même service que la météo (Open-Meteo, sans compte) : ne reçoit que le mot tapé. */
const SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const TIMEOUT_MS = 8000;

const LIMIT = 6;
const isOurs = (name: string, country: string) => {
  const place = knownDestination(name);
  return place !== null && !isZone(place) && place.country === country;
};

const known = new Map<string, WorldPlace[]>();

/** Endroits du monde qui portent ce nom. Ne lève jamais d'erreur : sans réseau, la liste est vide. */
export async function searchWorldPlaces(text: string, signal?: AbortSignal): Promise<WorldPlace[]> {
  const name = text.trim().slice(0, 60);
  if (name.length < 2) return [];
  const key = name.toLowerCase();
  const before = known.get(key);
  if (before) return before;
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, TIMEOUT_MS);
  signal?.addEventListener('abort', stop);
  try {
    const response = await fetch(`${SEARCH_URL}?name=${encodeURIComponent(name)}&count=10&language=fr&format=json`, { signal: controller.signal });
    if (!response.ok) return [];
    const places = sanitizeWorldPlaces(await response.json(), LIMIT, isOurs);
    if (known.size > 60) known.clear();
    known.set(key, places);
    return places;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}
