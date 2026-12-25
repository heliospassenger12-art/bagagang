/**
 * Code de secours : il rouvre les voyages chiffrés sur un autre appareil (ou après avoir effacé celui-ci).
 * Fabriqué par l'app, connu de la personne seule : ni le serveur ni BagaGang ne peuvent le retrouver.
 */
import * as Clipboard from 'expo-clipboard';

import { syncState } from '@/data/syncState';
import { formatRecoveryCode, parseRecoveryCode } from '@/domain/sealing';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { currentRemote, syncNow } from './sync/engine';
import type { Remote } from './sync/remote';
import { renewRecoveryCode, unlockKeyring } from './sync/vault';

function requireAccount(): { me: ID; remote: Remote } {
  const me = syncState.get().accountUserId;
  const remote = currentRemote();
  if (!me || !remote) throw new ServiceError('needs-account');
  return { me, remote };
}

async function online<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    throw error instanceof ServiceError ? error : new ServiceError('network', error instanceof Error ? error.message : '');
  }
}

/** Ouvre mes voyages avec le code de secours. `invalid` : mal recopié, ou ce n'est pas le bon. */
export async function enterRecoveryCode(input: string): Promise<void> {
  const { me, remote } = requireAccount();
  const code = parseRecoveryCode(input);
  if (!code) throw new ServiceError('invalid', 'recovery code');
  if (!(await online(() => unlockKeyring(remote, me, code)))) throw new ServiceError('invalid', 'wrong code');
  await syncNow();
}

/** Remplace le code : l'ancien ne marche plus. */
export async function newCode(): Promise<void> {
  const { me, remote } = requireAccount();
  // Le code a été changé sur un autre téléphone : l'écran demande celui-là avant de remplacer quoi que ce soit.
  if (!(await online(() => renewRecoveryCode(remote, me)))) throw new ServiceError('forbidden', 'code changed elsewhere');
  await syncNow();
}

export function markCodeNoted(): void {
  syncState.set({ recoveryNoted: true });
}

export async function copyRecoveryCode(): Promise<boolean> {
  const code = syncState.get().recoveryCode;
  try {
    return !!code && (await Clipboard.setStringAsync(formatRecoveryCode(code)));
  } catch {
    return false;
  }
}
