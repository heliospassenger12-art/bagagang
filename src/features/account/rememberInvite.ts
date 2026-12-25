import { syncState } from '@/data/syncState';
import { parseInviteLink } from '@/domain/sync';
import { capturedInviteKey } from '@/services/sync/inviteKey';

/** Garde le code et la clé d'un lien d'invitation, le temps de l'accueil et de la connexion. */
export function rememberInvite(link: string): void {
  const found = parseInviteLink(link);
  if (!found) return;
  const state = syncState.get();
  const known = state.pendingInviteCode === found.code ? state.pendingInviteKey : null;
  syncState.set({ pendingInviteCode: found.code, pendingInviteKey: found.key ?? capturedInviteKey(found.code) ?? known });
}
