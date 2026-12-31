import { syncState } from '@/data/syncState';
import { readInviteCard } from '@/domain/inviteCard';
import { parseInviteLink } from '@/domain/sync';
import { capturedInviteCard, capturedInviteKey } from '@/services/sync/inviteKey';

/** Garde le code, la clé et l'annonce d'un lien d'invitation, le temps de l'accueil et de la connexion. `false` : ce n'est pas un lien. */
export function rememberInvite(link: string): boolean {
  const found = parseInviteLink(link);
  if (!found) return false;
  const state = syncState.get();
  const known = state.pendingInviteCode === found.code ? state : null;
  syncState.set({
    pendingInviteCode: found.code,
    pendingInviteKey: found.key ?? capturedInviteKey(found.code) ?? known?.pendingInviteKey ?? null,
    pendingInviteCard: readInviteCard(link) ?? capturedInviteCard(found.code) ?? known?.pendingInviteCard ?? null,
  });
  return true;
}

let broken: string | null = null;

/** Un lien coupé par une messagerie ou mal recopié : gardé le temps de l'accueil (en mémoire seulement), pour le DIRE au lieu de l'oublier. */
export function noteBrokenInvite(code: string | null): void {
  broken = code?.slice(0, 40) || null;
}

export function brokenInvite(): string | null {
  return broken;
}

/** Voyage rejoint, ou lien écarté : plus rien n'attend. */
export function forgetInvite(): void {
  syncState.set({ pendingInviteCode: null, pendingInviteKey: null, pendingInviteCard: null });
}
