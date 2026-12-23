import { useCallback, useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { ALL_DAYS, type DaySelection, type ItineraryDay } from '@/domain/itinerary';
import { t, tn } from '@/i18n';
import { CategoryTile, useTheme } from '@/ui';

import { dayChipLabel } from './dayLabels';

export interface DaySelectorProps {
  days: readonly ItineraryDay[];
  value: DaySelection;
  onChange: (selection: DaySelection) => void;
  /** Nombre d'étapes de « Tout le voyage » (lu par VoiceOver). */
  allCount: number;
}

interface Span {
  x: number;
  width: number;
}

/**
 * Défilement MINIMAL pour que la pastille choisie soit entièrement visible, ou `null` si elle l'est déjà
 * (la rangée ne bouge pas : « Tout le voyage » reste en vue à l'ouverture). Une pastille cachée à droite
 * vient se caler sur le bord droit ; une pastille cachée à gauche vient en tête, la précédente sortant
 * tout entière (on recule seulement de l'espace `gap` entre deux pastilles). `lead` : marge des bords.
 */
function revealOffset(chip: Span, scrollX: number, viewport: number, lead: number, gap: number): number | null {
  if (chip.x < scrollX + gap) return chip.x <= lead ? 0 : chip.x - gap;
  if (chip.x + chip.width > scrollX + viewport - gap) return Math.max(0, chip.x + chip.width + lead - viewport);
  return null;
}

/**
 * Sélecteur de jour de l'itinéraire : « Tout le voyage », puis « Jour 1 · ven. 8 janv. »…
 * Une épingle marque les jours qui ont au moins une étape. La pastille choisie est ramenée à l'écran si besoin.
 */
export function DaySelector({ days, value, onChange, allCount }: DaySelectorProps) {
  const { spacing } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const spans = useRef(new Map<string, Span>());
  const viewport = useRef(0);
  const scrollX = useRef(0);
  // Premier affichage : on ramène le jour ouvert d'office sans animation, une seule fois.
  const firstReveal = useRef(true);

  const reveal = useCallback(
    (selection: DaySelection) => {
      const chip = spans.current.get(selection);
      if (!chip || viewport.current <= 0) return;
      const animated = !firstReveal.current;
      firstReveal.current = false;
      const x = revealOffset(chip, scrollX.current, viewport.current, spacing.lg, spacing.sm);
      if (x !== null) scrollRef.current?.scrollTo({ x, animated });
    },
    [spacing.lg, spacing.sm],
  );

  useEffect(() => {
    reveal(value);
  }, [value, reveal]);

  // Appelé par `onLayout` de chaque pastille (jamais pendant le rendu).
  const onChipLayout = (key: string, event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    spans.current.set(key, { x, width });
    if (key === value && firstReveal.current) reveal(value);
  };

  return (
    <View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
          scrollX.current = event.nativeEvent.contentOffset.x;
        }}
        onLayout={(event) => {
          viewport.current = event.nativeEvent.layout.width;
          if (firstReveal.current) reveal(value);
        }}
        accessibilityLabel={t('itinerary.days.selectorLabel')}
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingTop: spacing.xs, paddingBottom: spacing.sm }]}
        testID="itinerary-days">
        <View onLayout={(event) => onChipLayout(ALL_DAYS, event)}>
          <CategoryTile
            label={t('itinerary.days.all')}
            icon="map-outline"
            selected={value === ALL_DAYS}
            onPress={() => onChange(ALL_DAYS)}
            accessibilityLabel={t('itinerary.days.optionLabel', {
              label: t('itinerary.days.all'),
              steps: tn('itinerary.steps', allCount),
            })}
            testID="itinerary-day-all"
          />
        </View>
        {days.map((day) => {
          const label = dayChipLabel(day);
          return (
            <View key={day.day} onLayout={(event) => onChipLayout(day.day, event)}>
              <CategoryTile
                label={label}
                icon={day.steps.length > 0 ? 'location-outline' : undefined}
                selected={value === day.day}
                onPress={() => onChange(day.day)}
                accessibilityLabel={t('itinerary.days.optionLabel', { label, steps: tn('itinerary.steps', day.steps.length) })}
                testID={`itinerary-day-${day.day}`}
              />
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center' },
});
