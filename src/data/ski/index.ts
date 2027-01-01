/**
 * Stations de ski du monde entier prêtes à l'emploi. Les lignes de `resorts.ts` (Europe), `resortsAmerica.ts`, `resortsAsia.ts` et
 * `resortsSouth.ts` (Océanie, Afrique), GÉNÉRÉS, ne sont décodées qu'au premier besoin : l'app ne paie rien au démarrage.
 */
import { TIMEZONES } from '@/data/timezones';
import { decodeSkiResort, findSkiResort, skiResortAsDestination, type SkiResort } from '@/domain/skiResorts';
import type { Destination } from '@/domain/destinations';

import { SKI_RESORT_ROWS } from './resorts';
import { SKI_AMERICA_ROWS } from './resortsAmerica';
import { SKI_ASIA_ROWS } from './resortsAsia';
import { SKI_SOUTH_ROWS } from './resortsSouth';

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
  Q14874871: ['Mount Norquay'],
  Q3497349: ['Mont-Tremblant'],
};

/** Une station au nom court d'une vraie ville : « Brighton » est en Angleterre, « Alta » en Norvège. La station garde son nom entier. */
const FULL_NAME: Readonly<Record<string, string>> = { Q2840279: 'Alta Ski Area', Q4967720: 'Brighton Ski Resort' };

let decoded: readonly SkiResort[] | null = null;
let asDestinations: readonly Destination[] | null = null;

/** Toutes les stations relevées. */
export function skiResorts(): readonly SkiResort[] {
  if (!decoded) {
    decoded = [...SKI_RESORT_ROWS, ...SKI_AMERICA_ROWS, ...SKI_ASIA_ROWS, ...SKI_SOUTH_ROWS].map((row) => {
      const resort = decodeSkiResort(row);
      const spoken = SPOKEN[resort.id];
      const timezone = TIMEZONES[resort.id];
      return { ...resort, name: FULL_NAME[resort.id] ?? resort.name, ...(spoken ? { aliases: [...resort.aliases, ...spoken] } : null), ...(timezone ? { timezone } : null) };
    });
  }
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
