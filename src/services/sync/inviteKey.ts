/**
 * La clé d'un voyage chiffré arrive avec le lien d'invitation : `…/rejoindre/CODE#k=<clé>`. Ce qui suit
 * le « # » n'est jamais envoyé par le navigateur à un serveur. On la lit au chargement, avant que la
 * navigation ne change l'adresse, puis on l'efface de l'adresse (historique, partage de la page).
 */
import { Platform } from 'react-native';

import { readInviteCard, type InviteCard } from '@/domain/inviteCard';
import { isCutInvite, parseInviteLink } from '@/domain/sync';

/** `card` : qui invite et pour quel voyage, écrit à côté de la clé. `key` à `null` : elle est arrivée coupée. */
export type InviteLinkParts = { code: string; key: string | null; card: InviteCard | null };

function captureAtLoad(): InviteLinkParts | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location?.hash) return null;
  const link = window.location.pathname + window.location.hash;
  const found = parseInviteLink(link);
  // Même coupée, la clé ne reste pas dans l'adresse.
  if (!found || !(found.key || isCutInvite(link))) return null;
  window.history?.replaceState?.(window.history.state, '', window.location.pathname + window.location.search);
  return { ...found, card: readInviteCard(link) };
}

let captured: InviteLinkParts | null = captureAtLoad();

/** Clé du lien ouvert, pour CE code. */
export function capturedInviteKey(code: string): string | null {
  return captured?.code === code ? captured.key : null;
}

/** Vrai si le lien ouvert, pour CE code, est arrivé sans sa clé entière. */
export function capturedCutInvite(code: string): boolean {
  return captured?.code === code && captured.key === null;
}

/** Ce qu'annonçait le lien ouvert, pour CE code. */
export function capturedInviteCard(code: string): InviteCard | null {
  return captured?.code === code ? captured.card : null;
}

/** Oublie la clé (voyage rejoint). */
export function forgetCapturedKey(): void {
  captured = null;
}
