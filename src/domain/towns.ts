/**
 * Toutes les villes de France et les villes du monde de plus de 1 000 habitants, rangées en petits fichiers par leurs deux
 * premières lettres (docs/villes/villes.py). Logique PURE. Une ville a un point, un pays et un fuseau : rien n'est deviné.
 */
import { destinationCityPart, normalizeDestination, type Destination } from './destinations';
import { isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';

export interface Town extends Destination {
  /** Département, État… (« Haute-Savoie »), '' si inconnu. */
  region: string;
  point: GeoPoint;
  population: number;
}

/** Fichier où chercher ce qui est tapé : « Annecy » → « an » ; `null` sous deux lettres. */
export function townShard(text: string): string | null {
  const name = destinationCityPart(text);
  return name.length < 2 ? null : [...name.slice(0, 2)].map((letter) => (/[a-z0-9]/.test(letter) ? letter : '_')).join('');
}

const isText = (value: unknown): value is string => typeof value === 'string';

/** Nom du fichier du dessin d'une ville : le même calcul que `slug` dans docs/villes/planches.py. */
export function townArtKey(country: string, name: string): string {
  return `${country.toLowerCase()}-${normalizeDestination(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

/** La région à écrire sous un nom, sauf s'il la dit déjà : « Gordes (Vaucluse) ». */
export const regionBeside = (name: string, region: string): string => (name.includes(region) ? '' : region);

/** On écrit en français : « Bayonne » ou « Laval » veut d'abord dire celle de France, sauf si l'autre est dix fois plus grande. */
const weight = ({ country, population }: Town) => (country === 'FR' ? 10 : 1) * population;

/** Relit un fichier ; une ligne abîmée est sautée. Les plus peuplées d'abord, celles de France un peu avant. */
export function readTowns(json: unknown): Town[] {
  if (!Array.isArray(json)) return [];
  const towns = json.flatMap((row: unknown): Town[] => {
    if (!Array.isArray(row)) return [];
    const [name, country, region, latitude, longitude, population, timezone, ...aliases] = row as unknown[];
    if (!isText(name) || !isText(country) || !isText(region) || !isValidLatitude(latitude) || !isValidLongitude(longitude)) return [];
    return [
      {
        key: `town-${normalizeDestination(name).replace(/[^a-z0-9]+/g, '-')}`,
        name,
        country,
        region,
        point: { latitude, longitude },
        population: typeof population === 'number' ? population : 0,
        aliases: aliases.filter(isText),
        ...(isText(timezone) && timezone ? { timezone } : null),
      },
    ];
  });
  return towns.sort((a, b) => weight(b) - weight(a));
}

const namesOf = (town: Town) => [town.name, ...(town.aliases ?? [])].map(normalizeDestination);

/** La ville écrite en entier ; son propre nom passe avant une autre écriture, et la plus peuplée avant les autres. */
export function exactTown(text: string, towns: readonly Town[]): Town | null {
  const name = destinationCityPart(text);
  if (!name) return null;
  return towns.find((town) => normalizeDestination(town.name) === name) ?? towns.find((town) => namesOf(town).includes(name)) ?? null;
}

const ARTICLE = /^(le|la|les|l|los|las|el|the) /;

/**
 * Villes qui commencent par ce qui est tapé, les plus peuplées d'abord (« grand bornand » trouve « Le Grand-Bornand »). Une ville
 * écrite en entier n'est plus proposée, mais ses homonymes le sont : « Saint-Denis » laisse choisir celle de La Réunion.
 */
export function searchTowns(text: string, towns: readonly Town[], limit = 5): Town[] {
  const name = destinationCityPart(text);
  if (name.length < 2) return [];
  const exact = exactTown(text, towns);
  const homonym = `${name} (`;
  return towns
    .filter((town) =>
      exact
        ? town !== exact && town.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`\-_.]/g, ' ').toLowerCase().startsWith(homonym)
        : namesOf(town).some((one) => one.startsWith(name) || one.replace(ARTICLE, '').startsWith(name)),
    )
    .slice(0, limit);
}
