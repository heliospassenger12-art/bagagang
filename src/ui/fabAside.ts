/** Un petit tremblement du doigt ne fait pas bouger le bouton. */
const STEP = 8;

/**
 * Le bouton flottant doit-il s'écarter, après un défilement de `from` à `to` (`end` : tout en bas de la liste) ?
 * Oui en descendant ; non en remontant, tout en haut et tout en bas. `null` : trop peu de chemin pour changer.
 */
export function fabAsideAfter(from: number, to: number, end: number): boolean | null {
  if (to <= 0 || to >= end - STEP) return false;
  if (Math.abs(to - from) < STEP) return null;
  return to > from;
}
