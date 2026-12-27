import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useRows } from '@/data/db';
import { useCurrentUser } from '@/data/hooks';
import { tripStatus } from '@/domain/dates';

import { StartChoice } from './StartChoice';
import { FIRST_WAYS, START_PATHS, START_WAYS, TRAVEL_WAYS } from './startPaths';

/**
 * Le carrousel de la première ouverture, retrouvé quand on veut (demande du propriétaire, 27/12) : chevron en haut de
 * l'accueil, et « retour » depuis l'écran ouvert par une pochette. Dès le premier voyage, deux pochettes de plus : ses
 * futurs voyages (l'accueil) et ses anciens.
 */
export function StartScreen() {
  const me = useCurrentUser();
  const focused = useIsFocused();
  const myId = me?.id ?? null;
  const trips = useRows('trips', (trip) => !!myId && trip.memberIds.includes(myId), [myId]);
  const hasTrips = trips.length > 0;
  const travelling = trips.some((trip) => tripStatus(trip) === 'ongoing');
  const goHome = () => router.dismissTo('/');
  return (
    <>
      {focused ? <StatusBar style="light" /> : null}
      <StartChoice
        // Un manège par nombre de pochettes : il ne change pas de taille en tournant.
        key={travelling ? 'travel' : hasTrips ? 'all' : 'first'}
        ways={travelling ? TRAVEL_WAYS : hasTrips ? START_WAYS : FIRST_WAYS}
        onChoose={(way) => (way === 'future' ? goHome() : router.push(START_PATHS[way]))}
        onTutorial={hasTrips ? undefined : () => router.push('/tutorial')}
        onLater={hasTrips ? undefined : goHome}
      />
    </>
  );
}
