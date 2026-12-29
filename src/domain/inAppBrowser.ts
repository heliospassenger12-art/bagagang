/**
 * Le mini-navigateur d'une autre appli (lien touché dans TikTok, Instagram…). Il ne partage rien avec Safari ou Chrome :
 * un voyage créé là ne se retrouve plus. Fichier PUR.
 *
 * Ces applis se nomment elles-mêmes dans la « carte d'identité » du navigateur (`userAgent`) ; aucune liste officielle
 * n'existe, on ne garde donc que des noms sûrs. Inconnue ou absente : on ne dit rien.
 */
export interface InAppBrowser {
  app: string;
  system: 'iphone' | 'android';
}

/** Du plus précis au plus général : Messenger se présente aussi comme Facebook. */
const APPS: readonly [RegExp, string][] = [
  [/Instagram/, 'Instagram'],
  [/Barcelona/, 'Threads'],
  [/MessengerForiOS|Orca-Android/, 'Messenger'],
  [/FBAN|FBAV|FB_IAB/, 'Facebook'],
  [/musical_ly|TikTok|BytedanceWebview|trill_/i, 'TikTok'],
  [/Snapchat/, 'Snapchat'],
  [/LinkedInApp/, 'LinkedIn'],
  [/\[Pinterest\/|Pinterest for/, 'Pinterest'],
  [/Twitter for|TwitterAndroid/, 'X'],
];

export function inAppBrowser(agent: string): InAppBrowser | null {
  const system = /iPhone|iPad|iPod/.test(agent) ? 'iphone' : /Android/.test(agent) ? 'android' : null;
  const app = APPS.find(([mark]) => mark.test(agent))?.[1];
  return system && app ? { app, system } : null;
}

/** Où continuer dans le vrai navigateur : l'invitation reçue, entière (sa clé est au bout) ; sinon l'accueil du site. */
export function continueAt(entry: string, home: string): string {
  return /^https:\/\/[^?#]*\/rejoindre\/[^/?#]+/.test(entry) ? entry : home;
}

/**
 * L'adresse qui demande au téléphone d'ouvrir la page dans son vrai navigateur. Rien d'officiel sur iPhone : si l'appli
 * refuse, il ne se passe rien, et l'écran explique le chemin par son menu. La fin de l'adresse (`#…`) est gardée.
 */
export function outsideLink(address: string, system: InAppBrowser['system']): string | null {
  if (!/^https:\/\/[^\s]+$/.test(address)) return null;
  if (system === 'iphone') return `x-safari-${address}`;
  return `${address.replace(/^https/, 'intent')}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
}
