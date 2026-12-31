import { StyleSheet, View } from 'react-native';

import type { Place } from '@/domain/places';
import { Icon, Text, useTheme } from '@/ui';

import { accessLabel } from './discoverDisplay';

/** Accès en fauteuil d'un lieu, en une ligne : seulement quand quelqu'un du gang est à mobilité réduite. */
export function AccessLine({ place, color }: { place: Pick<Place, 'wheelchair'>; color?: string }) {
  const { spacing } = useTheme();
  const tone = place.wheelchair === 'yes' ? 'success' : place.wheelchair === 'no' ? 'danger' : 'secondary';
  return (
    <View style={[styles.row, { gap: spacing.xs }]} testID={`access-${place.wheelchair ?? 'unknown'}`}>
      <Icon name="accessibility" size={14} {...(color ? { color } : { tone })} />
      <Text variant="footnote" weight="semibold" tone={tone} style={[styles.flex, color ? { color } : null]}>
        {accessLabel(place)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' }, flex: { flexShrink: 1 } });
