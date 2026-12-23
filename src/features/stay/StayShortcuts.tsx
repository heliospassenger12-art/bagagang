import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { dailyGroupsFor } from '@/domain/places';
import { dailyPlaces } from '@/domain/tripCatalog';
import type { ID } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Card, Icon, Text, useTheme, type IconName } from '@/ui';

import { dailyPath, matchesPath } from './stayDisplay';
import type { StayCatalog } from './useStayCatalog';

interface TileProps {
  icon: IconName;
  title: string;
  hint: string;
  onPress: () => void;
  testID: string;
}

function Tile({ icon, title, hint, onPress, testID }: TileProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Card padding="sm" onPress={onPress} accessibilityLabel={`${title}. ${hint}`} style={styles.flex} testID={testID}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
          <Icon name={icon} size={20} tone="primary" />
        </View>
        <View style={styles.flex}>
          <Text variant="subhead" weight="semibold" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {hint}
          </Text>
        </View>
      </View>
    </Card>
  );
}

/**
 * Raccourcis d'Explorer : « Sur place » (courses, boulangerie, pharmacie autour du logement ; volet
 * Pratique) ou « Matchs à voir » (volet Agenda). Chacun a son écran.
 */
export function StayShortcuts({ tripId, stay, show, withPet = false }: { tripId: ID; stay: StayCatalog; show: 'daily' | 'matches'; withPet?: boolean }) {
  const { spacing } = useTheme();
  const { focus, daily, area } = stay;
  const dailyCount = useMemo(
    () => dailyGroupsFor(withPet).reduce((sum, group) => sum + dailyPlaces(daily, group, focus?.spot?.exact ?? null).length, 0),
    [daily, focus, withPet],
  );
  const venues = area?.parts.sport?.rows.length ?? 0;
  if (!focus) return null;
  return (
    <View style={[styles.row, { gap: spacing.sm }]} testID="stay-shortcuts">
      {show === 'daily' && focus.target ? (
        <Tile
          icon="basket-outline"
          title={t('stay.daily.title')}
          hint={dailyCount > 0 ? tn('stay.daily.count', dailyCount) : t('stay.shortcuts.dailyHint')}
          onPress={() => router.push(dailyPath(tripId))}
          testID="stay-open-daily"
        />
      ) : null}
      {show === 'matches' ? (
      <Tile
        icon="trophy-outline"
        title={t('stay.matches.title')}
        hint={venues > 0 ? tn('stay.matches.venuesCount', venues) : t('stay.shortcuts.matchesHint')}
        onPress={() => router.push(matchesPath(tripId))}
        testID="stay-open-matches"
      />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
