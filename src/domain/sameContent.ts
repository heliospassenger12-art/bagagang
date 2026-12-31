import { MOST_LEVELS } from './depth';

/** Un objet simple (celui d'une ligne de la base), et pas une date, une carte, un élément d'écran… */
function plain(value: object): value is Record<string, unknown> {
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Deux valeurs disent-elles la même chose ? L'ordre des champs ne compte pas, et un champ vide (`null`, `undefined`) vaut un
 * champ absent : la base en ligne rend ses champs dans un autre ordre, et n'écrit pas ceux qui n'ont pas été remplis.
 *
 * Sert à ne pas réécrire ce qu'on a déjà : une ligne relue sans rien de nouveau ne doit ni redessiner un écran, ni jeter le
 * livre qu'on vient de fabriquer, ni recadrer la carte sous les doigts. Au-delà de `levels` étages, on ne compare plus : « différent ».
 */
export function sameContent(a: unknown, b: unknown, levels = MOST_LEVELS): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || a === undefined || b === null || b === undefined) return (a ?? null) === (b ?? null);
  if (typeof a !== 'object' || typeof b !== 'object' || levels <= 0) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, index) => sameContent(item, b[index], levels - 1));
  }
  if (!plain(a) || !plain(b)) return false;
  for (const key of Object.keys(a)) if (!sameContent(a[key], b[key], levels - 1)) return false;
  // Restent les champs que seul `b` porte : ils doivent être vides.
  return Object.keys(b).every((key) => key in a || (b[key] ?? null) === null);
}
