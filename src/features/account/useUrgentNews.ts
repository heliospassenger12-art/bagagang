import { useState } from 'react';

import { useRows } from '@/data/db';
import { useSyncState } from '@/data/syncState';
import { loginCodeTimeLeft } from '@/domain/loginCode';

/**
 * L'accueil a-t-il quelque chose à dire tout de suite ? Code de connexion attendu, appareil inconnu, nouvel arrivant,
 * voyages fermés : ce que montrent `LoginCodeRow`, `NewDeviceCard`, `ArrivalsCard` et `RecoveryRow kind="locked"`.
 */
export function useUrgentNews(): boolean {
  const signedIn = useSyncState((state) => state.accountUserId !== null);
  const pending = useSyncState((state) => state.pendingLogin);
  const newDevice = useSyncState((state) => state.newDevices.length > 0);
  const arrivals = useSyncState((state) => state.arrivals);
  const keyringReady = useSyncState((state) => state.keyringLocked || state.recoveryCode !== null);
  const closedTrips = useSyncState((state) => state.lockedTripIds.some((id) => !state.tripKeys[id]) || state.strandedTripIds.length > 0);
  const users = useRows('users', () => true, []);
  const trips = useRows('trips', () => true, []);
  const [openedAt] = useState(() => Date.now());

  if (!signedIn) return loginCodeTimeLeft(pending, openedAt) > 0;
  const arrived = arrivals.some((one) => users.some((user) => user.id === one.userId) && trips.some((trip) => trip.id === one.tripId));
  return newDevice || arrived || (keyringReady && closedTrips);
}
