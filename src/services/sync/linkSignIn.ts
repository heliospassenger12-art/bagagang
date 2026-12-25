/**
 * Version web : connexion en touchant le lien reçu par e-mail.
 *
 * Supabase renvoie vers le site avec la session dans l'adresse (`#access_token=…&refresh_token=…`),
 * ou avec une erreur (`#error=…`, lien trop vieux par exemple). On la lit tout de suite, au
 * chargement, avant que la navigation ne change l'adresse, puis on l'efface de l'adresse.
 * `completeLinkSignIn` (dans `account.ts`) relie ensuite ce téléphone au compte.
 */
import { Platform } from 'react-native';

// Au même moment, et pour la même raison : la clé d'un lien d'invitation est lue puis effacée de l'adresse.
import './inviteKey';

export type LinkParams = { kind: 'session'; accessToken: string; refreshToken: string } | { kind: 'error'; code: string };

/** Lit la fin d'une adresse (`#…`) ; `null` si elle ne vient pas d'un lien de connexion. */
export function readLinkParams(hash: string): LinkParams | null {
  const text = hash.replace(/^#/, '');
  if (!text) return null;
  const params = new URLSearchParams(text);
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (accessToken && refreshToken) return { kind: 'session', accessToken, refreshToken };
  const error = params.get('error_code') ?? params.get('error');
  if (error) return { kind: 'error', code: error };
  return null;
}

function captureAtLoad(): LinkParams | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location) return null;
  const found = readLinkParams(window.location.hash);
  if (found && window.history?.replaceState) {
    // La session ne reste pas dans l'adresse (historique, partage de lien).
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
  return found;
}

let pending: LinkParams | null = captureAtLoad();

/** Le lien en attente (sans le retirer). */
export function pendingLink(): LinkParams | null {
  return pending;
}

/** Retire le lien en attente (traité). */
export function clearPendingLink(): void {
  pending = null;
}

/** Tests. */
export function setPendingLinkForTests(value: LinkParams | null): void {
  pending = value;
}

/** Adresse où revenir après le lien (version web seulement). */
export function linkRedirectUrl(): string | undefined {
  if (Platform.OS !== 'web') return undefined;
  const web = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  if (web) return `${web}/`;
  if (typeof window !== 'undefined' && window.location) return `${window.location.origin}/`;
  return undefined;
}
