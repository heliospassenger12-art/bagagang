import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { parseRoute, routeLabel } from '@/domain/roadTrip';
import type { Trip } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

/** Page du voyage : rappel des étapes d'un road trip, qui ouvre la route. Rien pour un voyage simple. */
export function RouteCard({ trip }: { trip: Pick<Trip, 'id' | 'destination'> }) {
  const { colors, spacing, radius } = useTheme();
  const stops = parseRoute(trip.destination);
  if (stops.length === 0) return null;
  const nights = stops.reduce((sum, stop) => sum + (stop.nights ?? 0), 0);
  const label = routeLabel(trip.destination);
  return (
    <PressableScale
      onPress={() => router.push(`/trip/${trip.id}/route`)}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={t('roadtrip.cardA11y', { route: label })}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md }]}
      testID="route-card">
      <View style={[styles.icon, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
        <Icon name="car-sport" size={24} tone="inverse" />
      </View>
      <View style={[styles.flex, { gap: 2 }]}>
        <Text variant="headline">{t('roadtrip.title')}</Text>
        <Text variant="subhead" numberOfLines={2}>
          {label}
        </Text>
        <Text variant="footnote" tone="secondary">
          {[tn('roadtrip.stops', stops.length), nights > 0 ? tn('roadtrip.nightsCount', nights) : null].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Icon name="chevron-forward" size={20} tone="secondary" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
