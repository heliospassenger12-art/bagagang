/**
 * Les aéroports du monde qui ont un code de billet (« AJA ») : ville, point et fuseau horaire.
 * Le fichier `public/radar/airports.json` est GÉNÉRÉ par `docs/radar/aeroports.py` (données publiques, CC0).
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import type { TimeZone } from './types';

export interface WorldAirport {
  /** « AJA » : celui du billet. */
  code: string;
  /** « LFKJ » : celui des pilotes, écrit dans les trajets des avions. */
  icao: string;
  /** La ville, sinon l'aéroport. */
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: TimeZone;
}

export interface WorldAirports {
  byCode: ReadonlyMap<string, WorldAirport>;
  byIcao: ReadonlyMap<string, WorldAirport>;
}

const isText = (value: unknown): value is string => typeof value === 'string';
const isWhole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

/** `null` : ce n'est pas le fichier attendu. Une ligne abîmée est écartée. */
export function readWorldAirports(json: unknown): WorldAirports | null {
  const { v, countries, zones, rows } = (json ?? {}) as Record<string, unknown>;
  if (v !== 1 || !Array.isArray(countries) || !Array.isArray(zones) || !Array.isArray(rows)) return null;
  const byCode = new Map<string, WorldAirport>();
  const byIcao = new Map<string, WorldAirport>();
  for (const row of rows as unknown[]) {
    if (!Array.isArray(row)) continue;
    const [code, icao, name, country, latitude, longitude, zone] = row as unknown[];
    if (!isText(code) || !isText(icao) || !isText(name) || !isWhole(country) || !isWhole(latitude) || !isWhole(longitude) || !isWhole(zone)) continue;
    const [land, timezone] = [countries[country] as unknown, zones[zone] as unknown];
    if (!isText(land) || !isText(timezone) || Math.abs(latitude) > 8500 || Math.abs(longitude) > 18000) continue;
    const airport: WorldAirport = { code, icao, name, country: land, latitude: latitude / 100, longitude: longitude / 100, timezone };
    byCode.set(code, airport);
    byIcao.set(icao, airport);
  }
  return byCode.size > 0 ? { byCode, byIcao } : null;
}
