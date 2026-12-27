import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useCurrentUser } from '@/data/hooks';
import { isUnnamed } from '@/domain/users';
import { t } from '@/i18n';

import { StartChoice } from './StartChoice';
import { START_PATHS } from './startPaths';

/**
 * Le carrousel de la première ouverture, retrouvé quand on veut (demande du propriétaire, 27/12) : chevron en haut de
 * l'accueil, et « retour » depuis l'écran ouvert par une pochette.
 */
export function StartScreen() {
  const me = useCurrentUser();
  const focused = useIsFocused();
  const name = me && !isUnnamed(me) ? me.name : null;
  return (
    <>
      {focused ? <StatusBar style="light" /> : null}
      <StartChoice
        greeting={name ? t('home.hello', { name }) : t('home.helloAnyone')}
        laterLabel={t('onboarding.myTrips')}
        onChoose={(way) => router.push(START_PATHS[way])}
        onTutorial={() => router.push('/tutorial')}
        onLater={() => router.dismissTo('/')}
      />
    </>
  );
}
