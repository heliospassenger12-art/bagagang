/**
 * La clé d'un voyage chiffré arrive avec le lien d'invitation : `…/rejoindre/CODE#k=<clé>`. Ce qui suit
 * le « # » n'est jamais envoyé par le navigateur à un serveur. On la lit au chargement, avant que la
 * navigation ne change l'adresse, puis on l'efface de l'adresse (historique, partage de la page).
 */
import { Platform } from 'react-native';

import { parseInviteLink } from '@/domain/sync';

export type InviteLinkParts = { code: string; key: string | null };

function captureAtLoad(): InviteLinkParts | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location?.hash) return null;
  const found = parseInviteLink(window.location.pathname + window.location.hash);
  if (!found?.key) return null;
  window.history?.replaceState?.(window.history.state, '', window.location.pathname + window.location.search);
  return found;
}

let captured: InviteLinkParts | null = captureAtLoad();

/** Clé du lien ouvert, pour CE code. */
export function capturedInviteKey(code: string): string | null {
  return captured?.code === code ? captured.key : null;
}

/** Oublie la clé (voyage rejoint). */
export function forgetCapturedKey(): void {
  captured = null;
}
