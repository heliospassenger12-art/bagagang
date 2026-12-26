/**
 * Le ciel le long d'un trajet montré au gang (Open-Meteo, sans compte ni clé). Ne partent que des points arrondis à 10 km
 * sur le chemin entre deux villes, et des jours : ni prénom, ni billet, ni position de téléphone.
 *
 * Ne lève jamais d'erreur : sans réponse, une liste vide, et le véhicule voyage sous un ciel dégagé.
 */
import { readSkies, skyRequest, type JourneySky, type SkyRequest } from '@/domain/journeySky';
import type { JourneyPoint } from '@/domain/journeyPath';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const HOURLY = 'cloud_cover,precipitation,snowfall,weather_code,visibility';
const TIMEOUT_MS = 12_000;
/** Une prévision change peu ; et le service est gratuit pour tout le monde. */
const CACHE_MS = 2 * 3_600_000;
/** Après un refus ou une panne, on attend avant de redemander. */
const RETRY_MS = 5 * 60_000;

interface Kept {
  at: number;
  skies: Promise<JourneySky[]>;
  failed: boolean;
}

const kept = new Map<string, Kept>();

/** Vide la mémoire (tests). */
export function clearJourneyWeather(): void {
  kept.clear();
}

function urlOf({ stops, start, end }: SkyRequest): string {
  const list = (name: 'latitude' | 'longitude') => stops.map((stop) => stop[name]).join(',');
  return `${FORECAST_URL}?latitude=${list('latitude')}&longitude=${list('longitude')}&hourly=${HOURLY}&timeformat=unixtime&start_date=${start}&end_date=${end}`;
}

async function ask(url: string, request: SkyRequest): Promise<JourneySky[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    return response.ok ? readSkies(await response.json(), request.stops) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** Le ciel que traverse ce trajet, heure par heure ; vide si on ne le sait pas. */
export async function journeySkies(track: readonly JourneyPoint[], km: number, now: number = Date.now()): Promise<JourneySky[]> {
  const request = skyRequest(track, km, now);
  if (!request) return [];
  const url = urlOf(request);
  const known = kept.get(url);
  if (known && now - known.at < (known.failed ? RETRY_MS : CACHE_MS)) return known.skies;
  if (kept.size > 40) kept.clear();
  const entry: Kept = { at: now, skies: ask(url, request), failed: false };
  kept.set(url, entry);
  const skies = await entry.skies;
  entry.failed = skies.length === 0;
  return skies;
}
