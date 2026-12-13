import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useCurrentUser, useTrip, useTripIdParam } from '@/data/hooks';
import { t } from '@/i18n';
import { EmptyState, Screen, type ScreenEdge } from '@/ui';

import { SimulationBanner } from './SimulationBanner';

export interface TripUnavailableProps {
  /** Bords protégés (par défaut haut et bas). Dans un onglet, passer `['top']`. */
  edges?: readonly ScreenEdge[];
}

/**
 * État vide affiché quand `useTripContext()` renvoie `null` : le voyage a été
 * supprimé, ou l'identité affichée (« Je suis… ») n'y participe pas.
 * Utilisable par tous les écrans d'un voyage.
 */
export function TripUnavailable({ edges = ['top', 'bottom'] }: TripUnavailableProps) {
  const trip = useTrip(useTripIdParam());
  const me = useCurrentUser();
  const notMember = !!trip && !!me && !trip.memberIds.includes(me.id);

  return (
    <Screen edges={edges} testID="trip-unavailable">
      <View style={styles.center}>
        <EmptyState
          icon="compass-outline"
          title={t('trip.unavailable.title')}
          message={notMember ? t('trip.unavailable.messageNotMember', { name: me.name }) : t('trip.unavailable.message')}
          actionLabel={t('trip.unavailable.back')}
          onAction={() => router.dismissTo('/')}
        />
        {/* En mode simulation, proposer de redevenir soi-même : c'est souvent la raison du blocage. */}
        <SimulationBanner />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
