/** Le site, installé sur l'écran d'accueil du téléphone (`scripts/web-app.mjs`). */
import * as Clipboard from 'expo-clipboard';
import { Platform } from 'react-native';

import { continueAt, inAppBrowser, outsideLink, type InAppBrowser } from '@/domain/inAppBrowser';

import { publicSite } from './publicSite';

const onSite = () => Platform.OS === 'web' && typeof window !== 'undefined' && typeof navigator !== 'undefined';

/** Vrai si le site a été ouvert depuis son icône, en plein écran. */
export function isInstalledSite(): boolean {
  if (!onSite()) return false;
  if ((navigator as { standalone?: boolean }).standalone === true) return true;
  return window.matchMedia?.('(display-mode: standalone)').matches ?? false;
}

export type InstallGuide = 'iphone' | 'android';

/** Le téléphone où le site est ouvert ; `null` sur un ordinateur ou dans l'app. */
function phone(): InstallGuide | null {
  if (!onSite()) return null;
  const agent = navigator.userAgent ?? '';
  // Un iPad se présente comme un Mac, mais un Mac n'a pas d'écran tactile.
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return 'iphone';
  return /Android/.test(agent) ? 'android' : null;
}

/** Site ouvert sur un iPhone ou un iPad (icône comprise). */
export function onIphone(): boolean {
  return phone() === 'iphone';
}

/** Safari lui-même : ni l'icône de l'écran d'accueil, ni Chrome ou Firefox pour iPhone, ni le navigateur d'une autre appli. */
export function isPlainSafari(): boolean {
  if (!onSite() || isInstalledSite()) return false;
  const agent = navigator.userAgent ?? '';
  return /Safari\//.test(agent) && !/Chrome|CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo|GSA\/|Android/.test(agent);
}

/** Quel mode d'emploi montrer ; `null` si c'est déjà fait, sur un ordinateur ou dans l'app. */
export function installGuide(): InstallGuide | null {
  return isInstalledSite() ? null : phone();
}

/** Safari et Chrome savent composer un numéro ou ouvrir un message sur un téléphone ; faux ailleurs. */
export function dialFromSite(link: `tel:${string}` | `sms:${string}`): boolean {
  if (!phone()) return false;
  window.location.href = link;
  return true;
}

/**
 * L'adresse par laquelle on est entré, lue tout de suite : l'app en change dès son premier écran. Celle d'une invitation
 * contient la clé du voyage : jamais affichée ni notée ailleurs qu'ici.
 */
const entry = onSite() ? (window.location?.href ?? '') : '';

const nextAddress = () => continueAt(entry, publicSite() ?? `${window.location.origin}/`);

/** Site ouvert dans TikTok, Instagram… ; `null` partout ailleurs. */
export function openedInApp(): InAppBrowser | null {
  return onSite() ? inAppBrowser(navigator.userAgent ?? '') : null;
}

/** Demande au téléphone d'ouvrir la même page dans son vrai navigateur. L'autre appli peut refuser, sans le dire. */
export function openOutside({ system }: InAppBrowser): void {
  const link = outsideLink(nextAddress(), system);
  if (link) window.location.href = link;
}

/** Pour coller l'adresse soi-même dans Safari ou Chrome. */
export async function copyEntryLink(): Promise<boolean> {
  try {
    return onSite() && (await Clipboard.setStringAsync(nextAddress()));
  } catch {
    return false;
  }
}

/**
 * Demande au navigateur de garder les voyages, même quand il manque de place. Firefox poserait une question à l'écran :
 * on ne lui demande rien.
 */
export async function keepSiteData(): Promise<void> {
  try {
    if (!onSite() || /Firefox|FxiOS/.test(navigator.userAgent ?? '')) return;
    if (!(await navigator.storage?.persisted?.())) await navigator.storage?.persist?.();
  } catch {
    // Navigateur sans cette possibilité : rien à faire.
  }
}
