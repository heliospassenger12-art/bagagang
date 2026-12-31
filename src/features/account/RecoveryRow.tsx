import { router } from 'expo-router';
import { useState } from 'react';

import { useSyncState } from '@/data/syncState';
import { t, tn } from '@/i18n';
import { Card, Icon, ListRow } from '@/ui';

import { RecoverySheet } from './RecoverySheet';

/**
 * Ligne « Code de secours ».
 * - `setting` : toujours là dès que les voyages sont chiffrés (Réglages › Sécurité) ;
 * - `reminder` : tant que le code n'est pas noté et qu'un voyage chiffré est en ligne (« Inviter » ; ailleurs, c'est la pastille rouge de l'avatar) ;
 * - `locked` : seulement s'il y a des voyages fermés sur ce téléphone (Voyages).
 */
export function RecoveryRow({ kind }: { kind: 'setting' | 'reminder' | 'locked' }) {
  const signedIn = useSyncState((state) => state.accountUserId !== null);
  const ready = useSyncState((state) => state.keyringLocked || state.recoveryCode !== null);
  const keyringLocked = useSyncState((state) => state.keyringLocked);
  const noted = useSyncState((state) => state.recoveryNoted);
  const closedTrips = useSyncState((state) => state.lockedTripIds.filter((id) => !state.tripKeys[id]).length + state.strandedTripIds.length);
  const hasTrip = useSyncState((state) => state.onlineTripIds.some((id) => !!state.tripKeys[id]));
  const [open, setOpen] = useState(false);

  if (!signedIn || !ready) return null;
  if (kind === 'reminder' && (noted || keyringLocked || !hasTrip)) return null;
  if (kind === 'locked' && closedTrips === 0) return null;

  const closed = kind === 'locked' || keyringLocked;
  // Trousseau ouvert mais voyage fermé : seul le lien d'invitation a sa clé. On va le coller.
  const needsLink = kind === 'locked' && !keyringLocked;
  return (
    <>
      <Card padding="none">
        <ListRow
          title={kind === 'locked' ? tn('account.recovery.lockedTrips', closedTrips) : t(kind === 'reminder' ? 'account.recovery.reminderTitle' : 'account.recovery.title')}
          subtitle={t(
            needsLink
              ? 'account.recovery.needsLink'
              : closed
                ? 'account.recovery.lockedHint'
                : kind === 'reminder'
                  ? 'account.recovery.reminderHint'
                  : 'account.recovery.rowHint',
          )}
          left={<Icon name={closed ? 'lock-closed-outline' : 'key-outline'} tone={closed || !noted ? 'warning' : 'primary'} />}
          onPress={() => (needsLink ? router.push('/join') : setOpen(true))}
          chevron
          testID={`recovery-${kind}`}
        />
      </Card>
      <RecoverySheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
