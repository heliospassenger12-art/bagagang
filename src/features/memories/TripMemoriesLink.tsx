import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { tripMemoryCounts } from '@/domain/memories';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Icon, Text, useTheme } from '@/ui';

import { memoriesPath } from './memoriesPaths';
import { countsLine } from './memoriesText';
import { useMemories } from './useMemories';

export interface TripMemoriesLinkProps {
  tripId: ID;
  /** Identité affichée : les compteurs ne tiennent compte que de ce qu'elle a le droit de voir. */
  viewerId: ID;
  testID?: string;
}

/**
 * Rappel « Souvenirs de ce voyage » pour l'écran du voyage : une ligne avec les compteurs
 * (cartes postales, vidéos, albums, photos) qui ouvre l'espace « Souvenirs » sur ce seul voyage.
 */
export function TripMemoriesLink({ tripId, viewerId, testID = 'open-trip-memories' }: TripMemoriesLinkProps) {
  const { colors, spacing, radius } = useTheme();
  const groups = useMemories(viewerId);
  const counts = useMemo(() => {
    const group = groups.find((entry) => entry.trip.id === tripId);
    return group ? tripMemoryCounts(group) : null;
  }, [groups, tripId]);
  const summary = counts && counts.all > 0 ? countsLine(counts) : t('memories.tripLink.empty');

  return (
    <Card
      onPress={() => router.push(memoriesPath({ tripId }))}
      accessibilityLabel={t('memories.tripLink.a11y', { summary })}
      testID={testID}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
          <Icon name="heart-outline" size={24} tone="accent" />
        </View>
        <View style={[styles.texts, { gap: 2 }]}>
          <Text variant="headline">{t('memories.tripLink.title')}</Text>
          <Text variant="footnote" tone="secondary" numberOfLines={2} testID={`${testID}-summary`}>
            {summary}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} tone="tertiary" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  texts: { flex: 1 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
