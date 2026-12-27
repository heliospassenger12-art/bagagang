import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { EmptyState, Screen } from '@/ui';

/** Adresse inconnue (lien coupé, ancien lien) : on rassure et on ramène aux voyages, au lieu de la page anglaise d'Expo. */
export function NotFoundScreen() {
  return (
    <Screen edges={['top', 'bottom']} testID="not-found">
      <View style={styles.center}>
        <EmptyState icon="compass-outline" title={t('trip.notFound.title')} message={t('trip.notFound.message')} actionLabel={t('trip.notFound.back')} onAction={() => router.replace('/')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
