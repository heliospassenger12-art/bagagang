/**
 * Stations de ski d'Europe prêtes à l'emploi. Les lignes de `resorts.ts` (fichier GÉNÉRÉ) ne sont
 * décodées qu'au premier besoin : l'app ne paie rien au démarrage.
 */
import { decodeSkiResort, findSkiResort, skiResortAsDestination, type SkiResort } from '@/domain/skiResorts';
import type { Destination } from '@/domain/destinations';

import { SKI_RESORT_ROWS } from './resorts';

export { SKI_RESORTS_DATE } from './resorts';

let decoded: readonly SkiResort[] | null = null;
let asDestinations: readonly Destination[] | null = null;

/** Toutes les stations relevées. */
export function skiResorts(): readonly SkiResort[] {
  if (!decoded) decoded = SKI_RESORT_ROWS.map(decodeSkiResort);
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
