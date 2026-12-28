import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Badge, elevation, IconButton, useTheme, type IconButtonProps } from '@/ui';

/** Bouton rond posé sur la page ou sur la carte, avec un nombre si besoin. */
export function RoundIcon({ count = 0, ...button }: Omit<IconButtonProps, 'size' | 'filled' | 'style'> & { count?: number }) {
  const theme = useTheme();
  return (
    <View>
      <IconButton {...button} style={[elevation(theme, 'sm'), styles.button, { backgroundColor: theme.colors.surface }]} />
      {count > 0 ? (
        <View style={styles.badge} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Badge count={count} />
        </View>
      ) : null}
    </View>
  );
}

/** Le cœur : mes envies et celles du gang. */
export function WishesHeart({ tripId, count }: { tripId: ID; count: number }) {
  return (
    <RoundIcon
      icon="heart"
      tone="accent"
      count={count}
      onPress={() => router.push(`/trip/${tripId}/wishes?show=mine`)}
      accessibilityLabel={count > 0 ? tn('discover.explore.heartA11y', count) : t('discover.explore.heart')}
      testID="explore-wishes"
    />
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22 },
  badge: { position: 'absolute', top: -6, right: -6 },
});
