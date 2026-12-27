import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useRows } from '@/data/db';
import { useCurrentUser } from '@/data/hooks';
import { isUnnamed } from '@/domain/users';
import { useUrgentNews } from '@/features/account/useUrgentNews';
import { t } from '@/i18n';

import { StartChoice } from './StartChoice';
import { FIRST_WAYS, START_PATHS, START_WAYS } from './startPaths';

/**
 * Le carrousel de la première ouverture, retrouvé quand on veut (demande du propriétaire, 27/12) : chevron en haut de
 * l'accueil, et « retour » depuis l'écran ouvert par une pochette. Dès le premier voyage, deux pochettes de plus : ses
 * futurs voyages (l'accueil) et ses anciens.
 */
export function StartScreen() {
  const me = useCurrentUser();
  const focused = useIsFocused();
  const myId = me?.id ?? null;
  const hasTrips = useRows('trips', (trip) => !!myId && trip.memberIds.includes(myId), [myId]).length > 0;
  const urgent = useUrgentNews();
  const goHome = () => router.dismissTo('/');
  const name = me && !isUnnamed(me) ? me.name : null;
  return (
    <>
      {focused ? <StatusBar style="light" /> : null}
      <StartChoice
        // Un manège par nombre de pochettes : il ne change pas de taille en tournant.
        key={hasTrips ? 'all' : 'first'}
        ways={hasTrips ? START_WAYS : FIRST_WAYS}
        greeting={name ? t('home.hello', { name }) : t('home.helloAnyone')}
        laterLabel={t('onboarding.home')}
        laterAlert={urgent}
        onChoose={(way) => (way === 'future' ? goHome() : router.push(START_PATHS[way]))}
        onTutorial={hasTrips ? undefined : () => router.push('/tutorial')}
        onLater={goHome}
      />
    </>
  );
}
