import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { JourneyPlace, JourneyVehicle } from '@/domain/journey';
import { searchPlaces, type PlaceChoice, type SearchBook } from '@/domain/placeSearch';
import { t } from '@/i18n';
import { searchWorldPlaces } from '@/services/worldPlaces';
import { Icon, IconButton, PressableScale, Text, TextField, useTheme, type IconName } from '@/ui';

const ICONS: Record<PlaceChoice['kind'], IconName> = { airport: 'airplane-outline', station: 'train-outline', town: 'location-outline' };
/** On laisse finir le mot avant d'interroger le service. */
const PAUSE_MS = 450;
/** Assez de propositions de l'app : inutile de demander ailleurs. */
const ENOUGH = 3;

export interface PlaceFieldProps {
  label: string;
  vehicle: JourneyVehicle;
  book: SearchBook;
  value: JourneyPlace | null;
  onChange: (place: JourneyPlace | null) => void;
  error?: string;
  testID?: string;
}

/** Les villes que l'app ne connaît pas, cherchées par leur nom (seul le mot tapé part). */
function useWorld(text: string, active: boolean): PlaceChoice[] {
  const [found, setFound] = useState<{ text: string; places: PlaceChoice[] }>({ text: '', places: [] });
  useEffect(() => {
    if (!active) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void searchWorldPlaces(text, controller.signal).then((places) => {
        if (controller.signal.aborted) return;
        const known = places.flatMap(({ id, name, detail, lon, lat, timezone }): PlaceChoice[] =>
          timezone ? [{ id: `world:${id}`, kind: 'town', place: { name, latitude: lat, longitude: lon, timezone }, detail }] : [],
        );
        setFound({ text, places: known });
      });
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, active]);
  return active && found.text === text ? found.places : [];
}

/** Une ville, une gare ou un aéroport, choisi dans une liste : jamais une adresse, le gang ne voit que la ville. */
export function PlaceField({ label, vehicle, book, value, onChange, error, testID }: PlaceFieldProps) {
  const { colors, radius, spacing } = useTheme();
  const [typed, setTyped] = useState('');
  const text = useDeferredValue(value ? '' : typed.trim());
  const ours = useMemo(() => searchPlaces(text, vehicle, book), [text, vehicle, book]);
  const world = useWorld(text, text.length >= 3 && ours.length < ENOUGH);
  const choices = [...ours, ...world.filter(({ place }) => !ours.some((one) => one.place.name === place.name && Math.abs(one.place.latitude - place.latitude) < 0.3))];

  return (
    <View style={{ gap: spacing.xs }}>
      <TextField
        label={label}
        accessibilityLabel={`${label}, ${t('journey.search.label')}`}
        value={value ? value.name : typed}
        onChangeText={(next) => {
          // Corriger une ville choisie, c'est en chercher une autre.
          setTyped(next);
          if (value) onChange(null);
        }}
        placeholder={t('journey.search.placeholder')}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={60}
        returnKeyType="done"
        error={typed && !value ? undefined : error}
        left={value ? <Icon name="checkmark-circle" size={20} tone="success" /> : <Icon name="search" size={18} tone="secondary" />}
        right={
          value || typed ? (
            <IconButton
              icon="close-circle"
              size="sm"
              tone="tertiary"
              onPress={() => {
                setTyped('');
                onChange(null);
              }}
              accessibilityLabel={t('journey.search.clear')}
              testID={testID ? `${testID}-clear` : undefined}
            />
          ) : undefined
        }
        testID={testID}
      />
      {choices.length > 0 ? (
        <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}>
          {choices.map((choice, index) => (
            <PressableScale
              key={choice.id}
              onPress={() => {
                onChange(choice.place);
                setTyped('');
              }}
              haptic="selection"
              scaleTo={0.99}
              accessibilityRole="button"
              accessibilityLabel={t('journey.search.a11y', { label, name: [choice.place.name, choice.detail].filter(Boolean).join(', ') })}
              style={[styles.row, { gap: spacing.md, paddingHorizontal: spacing.md }, index > 0 ? { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth } : null]}
              testID={testID ? `${testID}-choice-${index}` : undefined}>
              <Icon name={ICONS[choice.kind]} size={18} tone="secondary" />
              <Text variant="body" weight="medium" numberOfLines={1} style={styles.name}>
                {choice.place.name}
              </Text>
              {choice.detail ? (
                <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.detail}>
                  {choice.detail}
                </Text>
              ) : null}
            </PressableScale>
          ))}
        </View>
      ) : text.length >= 3 && !value ? (
        <Text variant="footnote" tone="secondary">
          {t('journey.search.none')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { minHeight: 46, flexDirection: 'row', alignItems: 'center' },
  name: { flexShrink: 1 },
  detail: { flex: 1, textAlign: 'right' },
});
