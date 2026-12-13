import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader } from '@/ui';

/** Retour à l'écran précédent, ou à l'onglet Albums si la page a été ouverte seule (web). */
export function backToAlbums(tripId: ID): void {
  if (router.canGoBack()) router.back();
  else router.replace(`/trip/${tripId}/albums`);
}

export interface AlbumUnavailableProps {
  tripId: ID;
}

/**
 * État vide affiché quand l'album n'existe plus ou n'est plus visible par
 * l'identité affichée (supprimé, repassé en privé, changement de « Je suis… »).
 */
export function AlbumUnavailable({ tripId }: AlbumUnavailableProps) {
  const back = () => backToAlbums(tripId);
  return (
    <Screen header={<ScreenHeader title={t('albums.title')} back={back} />} testID="album-unavailable">
      <View style={styles.center}>
        <EmptyState
          icon="eye-off-outline"
          title={t('albums.unavailable.title')}
          message={t('albums.unavailable.message')}
          actionLabel={t('albums.unavailable.back')}
          onAction={back}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
