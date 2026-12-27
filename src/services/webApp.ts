/** Le site, installé sur l'écran d'accueil du téléphone (`scripts/web-app.mjs`). */
import { Platform } from 'react-native';

const onSite = () => Platform.OS === 'web' && typeof window !== 'undefined' && typeof navigator !== 'undefined';

/** Vrai si le site a été ouvert depuis son icône, en plein écran. */
export function isInstalledSite(): boolean {
  if (!onSite()) return false;
  if ((navigator as { standalone?: boolean }).standalone === true) return true;
  return window.matchMedia?.('(display-mode: standalone)').matches ?? false;
}

export type InstallGuide = 'iphone' | 'android';

/** Quel mode d'emploi montrer ; `null` si c'est déjà fait, sur un ordinateur ou dans l'app. */
export function installGuide(): InstallGuide | null {
  if (!onSite() || isInstalledSite()) return null;
  const agent = navigator.userAgent ?? '';
  // Un iPad se présente comme un Mac, mais un Mac n'a pas d'écran tactile.
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return 'iphone';
  return /Android/.test(agent) ? 'android' : null;
}
