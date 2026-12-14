import { useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ALL_DAYS, type DaySelection, type ItineraryDay } from '@/domain/itinerary';
import { t, tn } from '@/i18n';
import { Chip, useTheme } from '@/ui';

import { dayChipLabel } from './dayLabels';

export interface DaySelectorProps {
  days: readonly ItineraryDay[];
  value: DaySelection;
  onChange: (selection: DaySelection) => void;
  /** Nombre d'étapes de « Tout le voyage » (lu par VoiceOver). */
  allCount: number;
}

/**
 * Sélecteur de jour de l'itinéraire : « Tout le voyage », puis « Jour 1 · ven. 8 janv. »…
 * Une épingle marque les jours qui ont au moins une étape. La pastille choisie est ramenée à l'écran.
 */
export function DaySelector({ days, value, onChange, allCount }: DaySelectorProps) {
  const { spacing } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef(new Map<string, number>());

  useEffect(() => {
    const x = offsets.current.get(value);
    if (x !== undefined) scrollRef.current?.scrollTo({ x: Math.max(0, x - spacing.lg), animated: true });
  }, [value, spacing.lg]);

  return (
    <View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel={t('itinerary.days.selectorLabel')}
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: spacing.sm }]}
        testID="itinerary-days">
        <View onLayout={(event) => offsets.current.set(ALL_DAYS, event.nativeEvent.layout.x)}>
          <Chip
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
            <View
              key={day.day}
              onLayout={(event) => {
                offsets.current.set(day.day, event.nativeEvent.layout.x);
                // Premier affichage : le jour ouvert d'office peut être hors de l'écran.
                if (day.day === value) {
                  scrollRef.current?.scrollTo({ x: Math.max(0, event.nativeEvent.layout.x - spacing.lg), animated: false });
                }
              }}>
              <Chip
                label={label}
                icon={day.steps.length > 0 ? 'location' : undefined}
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
