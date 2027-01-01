/**
 * Un plan d'eau n'est pas un lieu de baignade : on ne le propose pour nager que si la carte le dit (1er janvier 2027 : des bassins d'eaux de
 * pluie sortaient sous « Baignade »). Logique PURE. Mêmes mots dans `docs/baignade/baignade.py`, qui relit les fichiers déjà fabriqués.
 */

/** Ouvrage technique : eaux de pluie, eaux usées, incendie, déchets… Jamais une sortie. */
const TECHNICAL =
  /r[ée]tention|d[ée]tention|incendie|\borages?\b|pluvia|eaux? (?:de pluie|us[ée]es?|de ruissel)|phyto|lagunage|[ée]puration|traitement|d[ée]cant|sewage|waste|sludge|treatment|effluent|settling|sediment|tailing|storm ?water|cooling (?:pond|lake)|\bash pond|leachate|oxidation|slurry|evaporation pond|farm pond|landfill|d[ée]charge|uranium|cyanide|r[üu]ckhalte|\bkl[äa]r(?:teich|becken|anlage|werk)|nachkl[äa]r|abwasser|absetz|l[öo]sch(?:wasser|teich)|regenwasser|bergbezink|waterzuiver|depura|residual|relaves?\b|balsa de riego|vasca di (?:lamin|carico)|laminazione|oczyszcz|osadnik|отстойник|очистн|хвостохранилищ|шлам|пожарн|污水|尾矿|調整池|調節池|沈砂|防火|貯水槽|유수지|저류지|하수/iu;
export const isTechnicalWater = (name: string): boolean => TECHNICAL.test(name);

/** Un nom qui dit « lac » : sans fiche Wikidata, c'est ce qui sépare un lac d'une retenue de champ. */
const LAKE = /(?:^|[^\p{L}])(?:lacs?|lagu?s?|lagos?|laghi|laghetto|lagoa?|lagunas?|lagoons?|lakes?|lochs?|loughs?|tarns?|étangs?|estanys?|ibón|llyn|meer|jezioro|jezero|jazero|ezero|göl[üu]?|danau|tasik|озеро|λίμνη)(?![\p{L}])|(?:see|sjön?|sjø|tjärn(?:en)?|tjern(?:et)?|vatn(?:et)?|järvi|järv|jaure|湖|호수)(?![\p{L}])/iu;
export const saysLake = (name: string): boolean => LAKE.test(name) && !isTechnicalWater(name);

/** Ce que vaut un plan d'eau : on y nage (la carte le dit), on va le voir, ou rien. */
export function waterKind(tags: Readonly<Record<string, string>>): 'swimming' | 'lake' | null {
  const name = `${tags['name:fr'] ?? ''} ${tags.name ?? ''}`;
  if (isTechnicalWater(name)) return null;
  if (/^(?:yes|designated|permissive)$/.test(tags.swimming ?? tags.bathing ?? '')) return 'swimming';
  return tags.wikidata || (tags.water === 'lake' && saysLake(name)) ? 'lake' : null;
}
