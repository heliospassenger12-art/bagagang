import { useMemo } from 'react';
import { View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import { matchesTrail, type Trail, type TrailZone, type Trek } from '@/domain/trails';
import { PhotoRow } from '@/features/ideas/PhotoRow';
import { t } from '@/i18n';
import { townArt } from '@/services/townArt';
import { useTownSearch } from '@/services/towns';
import { Icon, IconButton, Text, TextField, useTheme } from '@/ui';

import { zoneName, type TrailPlace } from './trailLook';
import { TrailTile, type TrailEntry } from './TrailTile';

/** Ces îles et la Guyane ont leur code à part ; leurs sentiers sont rangés avec la France. */
const OVERSEAS = ['GP', 'MQ', 'GF', 'RE', 'YT'];
const NONE: readonly never[] = [];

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

/** Ce qui correspond : les pays, les villes autour desquelles chercher, puis les sentiers réputés à ce nom. */
export function TrailResults({ text, zones, treks = NONE, trails = NONE, onTown, onZone, tripId }: { text: string; zones: readonly TrailZone[]; treks?: readonly Trek[]; trails?: readonly Trail[]; onTown: (place: TrailPlace) => void; onZone: (zone: TrailZone) => void; tripId?: string }) {
  const { spacing } = useTheme();
  const { exact, suggestions } = useTownSearch(text);
  const towns = useMemo(() => {
    const covered = new Set([...zones, ...OVERSEAS]);
    return (exact ? [exact, ...suggestions] : suggestions).filter(({ country }) => covered.has(country)).slice(0, 6);
  }, [exact, suggestions, zones]);
  const lands = useMemo(() => zones.filter((zone) => matchesTrail(text, zoneName(zone))).slice(0, 3), [text, zones]);
  const entries = useMemo<TrailEntry[]>(() => {
    return [
      ...treks.filter((trek) => matchesTrail(text, trek.name, trek.subtitle, trek.from, trek.to)).map((item): TrailEntry => ({ kind: 'trek', item })),
      ...[...new Map(trails.map((trail) => [trail.id, trail])).values()].filter((trail) => matchesTrail(text, trail.name, trail.photoOf)).map((item): TrailEntry => ({ kind: 'trail', item })),
    ].slice(0, 6);
  }, [text, trails, treks]);
  if (lands.length + towns.length + entries.length === 0)
    return (
      <Text tone="secondary" align="center" style={{ paddingVertical: spacing.xl }} testID="trails-nothing">
        {t('trails.nothing')}
      </Text>
    );
  const town = (point: GeoPoint, name: string) => onTown({ name, point });
  return (
    <View style={{ gap: spacing.md }} testID="trails-results">
      {lands.map((zone) => (
        <PhotoRow key={zone} title={zoneName(zone)} subtitle={t('trails.famous')} source={null} icon="flag-outline" onPress={() => onZone(zone)} testID={`trails-zone-${zone}`} />
      ))}
      {towns.map((one, at) => (
        <PhotoRow
          key={`${one.key}-${one.region}-${at}`}
          title={t('trails.around', { place: one.name })}
          subtitle={[one.region, one.country === 'FR' ? '' : zoneName(one.country)].filter(Boolean).join(' · ') || t('trails.town')}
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
