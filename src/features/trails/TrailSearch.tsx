import { useMemo } from 'react';
import { View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import { matchesTrail, type TrailIndex } from '@/domain/trails';
import { PhotoRow } from '@/features/ideas/PhotoRow';
import { t } from '@/i18n';
import { townArt } from '@/services/townArt';
import { useTownSearch } from '@/services/towns';
import { Icon, IconButton, Text, TextField, useTheme } from '@/ui';

import type { TrailPlace } from './trailLook';
import { TrailTile, type TrailEntry } from './TrailTile';

/** Là où il y a des itinéraires, pour l'instant. */
const COVERED = new Set(['FR', 'GP', 'MQ', 'GF', 'RE', 'YT']);

export function TrailSearchField({ value, onChange, autoFocus }: { value: string; onChange: (text: string) => void; autoFocus?: boolean }) {
  return (
    <TextField
      value={value}
      onChangeText={onChange}
      autoFocus={autoFocus}
      placeholder={t('trails.search')}
      accessibilityLabel={t('trails.search')}
      autoCorrect={false}
      returnKeyType="search"
      maxLength={80}
      left={<Icon name="search" size={18} tone="secondary" />}
      right={value ? <IconButton icon="close-circle" tone="tertiary" onPress={() => onChange('')} accessibilityLabel={t('trails.searchClear')} testID="trails-search-clear" /> : undefined}
      testID="trails-search"
    />
  );
}

/** Ce qui correspond : les sentiers réputés à ce nom, puis les villes autour desquelles chercher. */
export function TrailResults({ text, index, onTown, tripId }: { text: string; index: TrailIndex | null; onTown: (place: TrailPlace) => void; tripId?: string }) {
  const { spacing } = useTheme();
  const { exact, suggestions } = useTownSearch(text);
  const towns = useMemo(() => (exact ? [exact, ...suggestions] : suggestions).filter(({ country }) => COVERED.has(country)).slice(0, 6), [exact, suggestions]);
  const entries = useMemo<TrailEntry[]>(() => {
    if (!index) return [];
    return [
      ...index.treks.filter((trek) => matchesTrail(text, trek.name, trek.subtitle, trek.from, trek.to)).map((item): TrailEntry => ({ kind: 'trek', item })),
      ...[...index.walks, ...index.skitours].filter((trail) => matchesTrail(text, trail.name, trail.photoOf)).map((item): TrailEntry => ({ kind: 'trail', item })),
    ].slice(0, 6);
  }, [index, text]);
  if (towns.length + entries.length === 0)
    return (
      <Text tone="secondary" align="center" style={{ paddingVertical: spacing.xl }} testID="trails-nothing">
        {t('trails.nothing')}
      </Text>
    );
  const town = (point: GeoPoint, name: string) => onTown({ name, point });
  return (
    <View style={{ gap: spacing.md }} testID="trails-results">
      {towns.map((one, at) => (
        <PhotoRow
          key={`${one.key}-${one.region}-${at}`}
          title={t('trails.around', { place: one.name })}
          subtitle={one.region || t('trails.town')}
          source={townArt(one.name, one.country)}
          icon="location-outline"
          onPress={() => town(one.point, one.name)}
          testID={`trails-town-${at}`}
        />
      ))}
      {entries.map((entry, at) => (
        <TrailTile key={entry.item.id} entry={entry} index={at} big tripId={tripId} />
      ))}
    </View>
  );
}
