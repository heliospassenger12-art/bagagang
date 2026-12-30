/**
 * Dire un endroit en français : le nom court d'une ville (« Sagres » pour « Sagres (Faro) ») et la bonne préposition
 * (« à Lyon », « au Havre », « en Bretagne », « sur l'île de Ré »). Logique PURE : des mots, rien d'autre.
 */

/** Le nom à montrer : sans la précision qui sert à reconnaître la ville (« Sagres (Faro) », « Lagos, Portugal »). */
export function shortPlaceName(name: string): string {
  const [first = ''] = name.split(',');
  return first.replace(/\s*\([^()]*\)?\s*$/, '').trim() || name.trim();
}

/** Mots qui perdent leur majuscule au milieu d'une phrase : « sur l'île de Ré », « au lac d'Annecy ». */
const COMMON =
  /^(Îles?|Lacs?|Gorges|Golfe|Châteaux?|Plages|Presqu’île|Bassin|Marais|Baie|Vallée|Delta|Désert|Chutes|Dune|Mont|Mer|Cap|Pont|Fjords) /;

/**
 * « en » + « Bretagne », « sur l’ » + « Île de Ré » → « sur l’île de Ré ». Une phrase déjà entière (« aux Saintes ») revient telle quelle ;
 * « à » devant « Le » ou « Les » se contracte : « au Havre ».
 */
export function placeAt(at: string, name: string): string {
  if (/\p{Lu}/u.test(at)) return at;
  if (at === 'à') {
    const [, article, rest] = /^(Les?) (.+)$/.exec(name) ?? [];
    if (article && rest) return `${article === 'Les' ? 'aux' : 'au'} ${rest}`;
  }
  const said = COMMON.test(name) ? name.charAt(0).toLocaleLowerCase('fr') + name.slice(1) : name;
  return at.endsWith('’') ? `${at}${said}` : `${at} ${said}`;
}

/** Une ville : « à Lyon », « au Mans », « aux Sables-d'Olonne », « à La Rochelle ». */
export const atTown = (name: string): string => placeAt('à', shortPlaceName(name));
