import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useMyTrips } from '@/features/home/useMyTrips';

import { StartChoice } from './StartChoice';
import { START_PATHS, startWays } from './startPaths';

/**
 * Le carrousel de la première ouverture, retrouvé quand on veut (demande du propriétaire, 27/12) : chevron en haut de
 * l'accueil, et « retour » depuis l'écran ouvert par une pochette. Toujours quatre pochettes ; pendant un voyage, les
 * siens passent devant ; au retour, les anciens.
 */
export function StartScreen() {
  const focused = useIsFocused();
  const mine = useMyTrips();
  const hasTrips = !mine.empty;
  const ways = startWays(mine);
  const goHome = () => router.dismissTo('/');
  return (
    <>
      {focused ? <StatusBar style="light" /> : null}
      <StartChoice
        // Un manège par ordre : les pochettes ne changent pas de place en tournant.
        key={ways[0]}
        ways={ways}
        onChoose={(way) => (way === 'future' ? goHome() : router.push(START_PATHS[way]))}
        onTutorial={hasTrips ? undefined : () => router.push('/tutorial')}
        onLater={hasTrips ? undefined : goHome}
      />
    </>
  );
}
