import { useRows } from '@/data/db';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { useSyncState } from '@/data/syncState';

export interface ProfileAlerts {
  /** Code de secours pas encore noté, alors qu'un voyage chiffré est en ligne. */
  recovery: boolean;
  /** Aucune adresse e-mail (ni fiche, ni compte), une fois le premier voyage créé. Le téléphone, lui, reste facultatif. */
  email: boolean;
  any: boolean;
}

/** Ce qui mérite la pastille rouge sur l'avatar. Jamais quand on regarde l'app comme quelqu'un d'autre. */
export function useProfileAlerts(): ProfileAlerts {
  const me = useCurrentUser();
  const isOwner = useSession((state) => state.deviceUserId !== null && state.deviceUserId === state.currentUserId);
  const myId = me?.id ?? null;
  const hasTrip = useRows('trips', (trip) => !!myId && trip.memberIds.includes(myId), [myId]).length > 0;
  const accountEmail = useSyncState((state) => (state.accountUserId ? state.accountEmail : null));
  const codeToNote = useSyncState(
    (state) =>
      state.accountUserId !== null &&
      state.recoveryCode !== null &&
      !state.keyringLocked &&
      !state.recoveryNoted &&
      state.onlineTripIds.some((id) => !!state.tripKeys[id]),
  );
  const recovery = isOwner && codeToNote;
  const email = isOwner && hasTrip && !me?.email && !accountEmail;
  return { recovery, email, any: recovery || email };
}
