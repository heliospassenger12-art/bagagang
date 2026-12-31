/**
 * Site : couleur de la barre du haut (heure, batterie), qui prolonge l'écran affiché.
 * Dans l'app iPhone, l'écran passe déjà sous cette barre : rien à faire.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';

let base: string | null = null;
/** Écrans qui demandent leur propre couleur ; le dernier arrivé l'emporte. */
let asked: { color: string; over: boolean }[] = [];

function paint(): void {
  const color = (asked.findLast((one) => one.over) ?? asked[asked.length - 1])?.color ?? base;
  // Le logo de la page est encore devant (`scripts/web-app/ouverture.js`) : la barre reste crème comme lui.
  if (!color || document.getElementById('ouverture')) return;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

const onSite = () => Platform.OS === 'web' && typeof document !== 'undefined';

/** Couleur de fond du thème, posée une fois pour toute l'app. */
export function useBaseBarColor(color: string): void {
  useEffect(() => {
    if (!onSite()) return;
    base = color;
    document.body.style.backgroundColor = color;
    paint();
  }, [color]);
}

/**
 * Un écran dont le haut a sa propre couleur ; `null` quand il n'est plus regardé.
 * `over` : posé par-dessus toute l'app (ouverture), il passe avant les écrans qui arrivent dessous.
 */
export function useBarColor(color: string | null, over = false): void {
  useEffect(() => {
    if (!color || !onSite()) return undefined;
    const mine = { color, over };
    asked = [...asked, mine];
    paint();
    return () => {
      asked = asked.filter((one) => one !== mine);
      paint();
    };
  }, [color, over]);
}
