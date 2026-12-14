import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { formatDistance } from '@/domain/itinerary';
import type { TransportHint } from '@/domain/transport';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

import { transportPath } from './transportDisplay';

export interface TransportHintLinkProps {
  tripId: ID;
  hint: TransportHint | null;
  /** Dans l'itinéraire : un trait vertical à gauche prolonge la frise des étapes. */
  withRail?: boolean;
  testID?: string;
}

/**
 * Petit lien glissé dans l'itinéraire : « Comment se déplacer en arrivant ? » après un vol ou un
 * train, ou « Comment s'y rendre ? · 2,4 km » entre deux étapes éloignées. Rien sans `hint`
 * (notamment quand le voyage est réglé sur « propre véhicule », voir `transportHintBefore`).
 */
export function TransportHintLink({ tripId, hint, withRail = false, testID }: TransportHintLinkProps) {
  const { colors, spacing, radius } = useTheme();
  if (!hint) return null;
  const isArrival = hint.kind === 'arrival';
  const label = isArrival ? t('transport.hint.arrival') : t('transport.hint.leg');
  const a11y = isArrival
    ? t('transport.hint.a11yArrival')
    : t('transport.hint.a11yLeg', { distance: formatDistance(hint.meters) });
  const href = isArrival
    ? transportPath(tripId, { arrival: hint.eventId })
    : transportPath(tripId, { from: hint.fromId, to: hint.toId, meters: Math.round(hint.meters) });
  return (
    <View style={[styles.wrap, { gap: spacing.md, paddingBottom: spacing.sm, marginTop: withRail ? 0 : spacing.md }]}>
      {withRail ? (
        <View style={styles.rail}>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
        </View>
      ) : null}
      <PressableScale
        onPress={() => router.push(href)}
        accessibilityRole="link"
        accessibilityLabel={a11y}
        style={[
          styles.pill,
          { gap: spacing.xs, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
        ]}
        testID={testID}>
        <Icon name={isArrival ? 'navigate-outline' : 'swap-vertical'} size={16} tone="primary" />
        <Text variant="footnote" weight="semibold" tone="primary">
          {label}
        </Text>
        <Icon name="chevron-forward" size={14} tone="primary" />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row' },
  // Mêmes mesures que la frise de l'itinéraire (src/features/itinerary/StepRow.tsx).
  rail: { width: 30, alignItems: 'center' },
  line: { width: 2, flex: 1, borderRadius: 1 },
  pill: { minHeight: 44, flexDirection: 'row', alignItems: 'center' },
});
