/**
 * Stations de ski d'Europe prêtes à l'emploi. Les lignes de `resorts.ts` (fichier GÉNÉRÉ) ne sont
 * décodées qu'au premier besoin : l'app ne paie rien au démarrage.
 */
import { decodeSkiResort, findSkiResort, skiResortAsDestination, type SkiResort } from '@/domain/skiResorts';
import type { Destination } from '@/domain/destinations';

import { SKI_RESORT_ROWS } from './resorts';

export { SKI_RESORTS_DATE } from './resorts';

/** Comme on les appelle vraiment, quand Wikidata ne le dit pas : « Chamonix », et non « Chamonix-Mont-Blanc ». */
const SPOKEN: Readonly<Record<string, readonly string[]>> = {
  Q137031272: ['Chamonix'],
  Q3355386: ['Orcières', 'Orcières Merlette'],
  Q214364: ['L’Alpe d’Huez'],
  Q974478: ['Les 2 Alpes', '2 Alpes'],
  Q3462692: ['Saint-Lary'],
  Q844809: ['Luchon', 'Bagnères-de-Luchon'],
  Q659996: ['St. Anton', 'Sankt Anton', 'Saint-Anton'],
  Q1502252: ['Baqueira'],
  Q911159: ['Cervinia'],
  Q24456: ['Le Pas de la Case'],
};

let decoded: readonly SkiResort[] | null = null;
let asDestinations: readonly Destination[] | null = null;

/** Toutes les stations relevées. */
export function skiResorts(): readonly SkiResort[] {
  if (!decoded) decoded = SKI_RESORT_ROWS.map(decodeSkiResort).map((resort) => (SPOKEN[resort.id] ? { ...resort, aliases: [...resort.aliases, ...SPOKEN[resort.id]!] } : resort));
  return decoded;
}

/** Les stations vues comme des destinations (pays → fuseau, devise, papiers d'entrée). */
export function skiDestinations(): readonly Destination[] {
  if (!asDestinations) asDestinations = skiResorts().map(skiResortAsDestination);
  return asDestinations;
}

/** La station qui porte exactement le nom de la destination (première étape d'un road trip), ou `null`. */
export function skiResortFor(destination: string): SkiResort | null {
  return findSkiResort(destination, skiResorts());
}

/** Une station par sa clé de destination (« ski-Q12345 »). */
export function skiResortByKey(key: string): SkiResort | null {
  return skiResorts().find((resort) => `ski-${resort.id}` === key) ?? null;
}
