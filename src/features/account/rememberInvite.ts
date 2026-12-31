import type { Href } from 'expo-router';

import { syncState } from '@/data/syncState';
import { readInviteCard } from '@/domain/inviteCard';
import { isCutInvite, parseInviteLink } from '@/domain/sync';
import { capturedCutInvite, capturedInviteCard, capturedInviteKey } from '@/services/sync/inviteKey';

/** Vrai si ce lien n'ouvrira rien : son code est illisible, ou la clé est arrivée coupée et on ne l'a pas déjà reçue entière. */
export function isBrokenInvite(link: string): boolean {
  const found = parseInviteLink(link);
  if (!found) return true;
  if (!isCutInvite(link) && !(capturedCutInvite(found.code) && !found.key)) return false;
  const { pendingInviteCode, pendingInviteKey } = syncState.get();
  return !(pendingInviteCode === found.code && pendingInviteKey);
}

/** Garde le code, la clé et l'annonce d'un lien d'invitation, le temps de l'accueil et de la connexion. `false` : ce lien n'ouvrira rien. */
export function rememberInvite(link: string): boolean {
  const found = parseInviteLink(link);
  if (!found || isBrokenInvite(link)) return false;
  const state = syncState.get();
  const known = state.pendingInviteCode === found.code ? state : null;
  syncState.set({
    pendingInviteCode: found.code,
    pendingInviteKey: found.key ?? capturedInviteKey(found.code) ?? known?.pendingInviteKey ?? null,
    pendingInviteCard: readInviteCard(link) ?? capturedInviteCard(found.code) ?? known?.pendingInviteCard ?? null,
  });
  return true;
}

let broken = false;

/** Un lien coupé par une messagerie ou mal recopié : retenu le temps de l'accueil (en mémoire seulement), pour le DIRE au lieu de l'oublier. */
export function noteBrokenInvite(yes: boolean): void {
  broken = yes;
}

export function brokenInvite(): boolean {
  return broken;
}

/** « Rejoindre un voyage » ouvert par un lien : le code, ou le fait que le lien est abîmé. */
export function joinHref(code: string | null): Href {
  return { pathname: '/join', params: code ? { code } : { broken: '1' } };
}

/** Voyage rejoint, ou lien écarté : plus rien n'attend. */
export function forgetInvite(): void {
  syncState.set({ pendingInviteCode: null, pendingInviteKey: null, pendingInviteCard: null });
}
