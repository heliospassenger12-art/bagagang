import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { DESTINATION_COUNTRIES } from '@/data/destinations';
import { angularDistance } from '@/domain/globe';
import type { WorldPlace, WorldPlaceKind } from '@/domain/worldPlaces';
import { t } from '@/i18n';
import { searchWorldPlaces } from '@/services/worldPlaces';
import { elevation, Icon, IconButton, PressableScale, Text, useTheme, type IconName } from '@/ui';

import { searchMarkers, spotMarker, type GlobeMarker } from './globeData';

/** On attend une petite pause dans la frappe avant de demander au service. */
const PAUSE_MS = 280;
/** Un endroit du monde aussi proche d'une ville de l'app, c'est elle. */
const SAME_DEGREES = 0.35;

interface GlobeSearchProps {
  /** `kind` : d'où regarder l'endroit (un pays de haut, une ville au ras des toits). */
  onPick: (marker: GlobeMarker, kind: WorldPlaceKind) => void;
  onSurprise: () => void;
}

interface Hit {
  marker: GlobeMarker;
  kind: WorldPlaceKind;
  icon: IconName;
  detail: string;
}

const WORLD_ICONS: Record<WorldPlaceKind, IconName> = { country: 'flag', region: 'map', city: 'location', nature: 'leaf' };

function markerHit(marker: GlobeMarker): Hit {
  const country = marker.idea?.country ?? (marker.resort ? DESTINATION_COUNTRIES[marker.resort.country]?.name : undefined);
  return { marker, kind: marker.kind === 'resort' ? 'nature' : 'city', icon: marker.icon, detail: country ?? '' };
}
const worldHit = (place: WorldPlace): Hit => ({ marker: spotMarker(place), kind: place.kind, icon: WORLD_ICONS[place.kind], detail: place.detail });

/** « On va où ? » : une ville, un pays, n'importe où dans le monde ; on y vole en le touchant. */
export function GlobeSearch({ onPick, onSurprise }: GlobeSearchProps) {
  const theme = useTheme();
  const { colors, spacing, radius, typography } = theme;
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [world, setWorld] = useState<{ text: string; places: WorldPlace[] }>({ text: '', places: [] });
  const wanted = text.trim();
  const busy = open && wanted.length > 1 && world.text !== wanted;

  useEffect(() => {
    if (wanted.length < 2) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const places = await searchWorldPlaces(wanted, controller.signal);
      if (!controller.signal.aborted) setWorld({ text: wanted, places });
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [wanted]);

  const hits = useMemo<Hit[]>(() => {
    if (wanted.length < 2) return [];
    const mine = searchMarkers(wanted);
    const others = world.places.filter((place) => !mine.some((marker) => angularDistance(marker.lon, marker.lat, place.lon, place.lat) < SAME_DEGREES));
    return [...mine.map(markerHit), ...others.map(worldHit)].slice(0, 7);
  }, [wanted, world]);

  const leave = () => {
    setOpen(false);
    field.current?.blur();
    Keyboard.dismiss();
  };
  const pick = (hit: Hit) => {
    setText('');
    leave();
    onPick(hit.marker, hit.kind);
  };
  const shown = open && wanted.length > 1;

  return (
    <View style={styles.flex}>
      <View style={[styles.bar, elevation(theme, 'md'), { backgroundColor: colors.surface, paddingLeft: spacing.md, gap: spacing.sm }]}>
        <Icon name="search" size={19} color={colors.primary} />
        <TextInput
          ref={field}
          value={text}
          onChangeText={setText}
          onFocus={() => setOpen(true)}
          onSubmitEditing={() => {
            const first = hits[0];
            if (first) pick(first);
          }}
          placeholder={t('globe.search')}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t('globe.searchA11y')}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="go"
          maxLength={60}
          style={[styles.input, typography.body, { color: colors.text }]}
          testID="globe-search"
        />
        {busy ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        {text || open ? (
          <IconButton
            icon="close"
            size="sm"
            onPress={() => {
              setText('');
              leave();
            }}
            accessibilityLabel={t('globe.searchClear')}
            style={{ marginRight: spacing.sm }}
            testID="globe-search-clear"
          />
        ) : (
          <IconButton icon="dice" tone="accent" onPress={onSurprise} accessibilityLabel={t('globe.surprise')} style={{ marginRight: spacing.xs }} testID="globe-surprise" />
        )}
      </View>
      {shown ? (
        <View style={[styles.list, elevation(theme, 'lg'), { backgroundColor: colors.surface, borderRadius: radius.lg, marginTop: spacing.xs }]} testID="globe-search-results">
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll}>
            {hits.map((hit) => (
              <PressableScale
                key={hit.marker.id}
                onPress={() => pick(hit)}
                accessibilityRole="button"
                accessibilityLabel={t('globe.flyTo', { name: hit.marker.label })}
                style={[styles.row, { gap: spacing.md, paddingHorizontal: spacing.md }]}
                testID={`globe-result-${hit.marker.id}`}>
                <Icon name={hit.icon} size={18} color={colors.primary} />
                <View style={styles.flex}>
                  <Text variant="callout" weight="semibold" numberOfLines={1}>
                    {hit.marker.label}
                  </Text>
                  {hit.detail ? (
                    <Text variant="caption" tone="secondary" numberOfLines={1}>
                      {hit.detail}
                    </Text>
                  ) : null}
                </View>
                <Icon name="airplane" size={16} color={colors.accent} />
              </PressableScale>
            ))}
            {hits.length === 0 && !busy ? (
              <Text variant="footnote" tone="secondary" style={{ padding: spacing.md }}>
                {t('globe.searchNone')}
              </Text>
            ) : null}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, height: 48, paddingVertical: 0, outlineWidth: 0, outlineStyle: 'solid' },
  list: { position: 'absolute', top: 48, left: 0, right: 0, overflow: 'hidden' },
  scroll: { maxHeight: 330 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
});
