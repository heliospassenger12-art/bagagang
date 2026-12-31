/** Nos contenus tiennent en une dizaine d'étages (carte postale, réglages d'un film, valise). Bien au-delà, c'est un contenu fabriqué. */
export const MOST_LEVELS = 24;

/**
 * Vrai si `value` est imbriqué au-delà de `most` étages. Quelques milliers de « [ » suffisent à bloquer un téléphone : tout ce qui relit
 * un tel contenu en s'appelant soi-même (l'enregistrement compris) échoue. D'où un parcours étage par étage.
 */
export function tooDeep(value: unknown, most = MOST_LEVELS): boolean {
  const nested = (one: unknown): one is object => typeof one === 'object' && one !== null;
  let floor = [value].filter(nested);
  for (let level = 0; floor.length > 0; level++) {
    if (level >= most) return true;
    floor = floor.flatMap((one) => Object.values(one).filter(nested));
  }
  return false;
}
