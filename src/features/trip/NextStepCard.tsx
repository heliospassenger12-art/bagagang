import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { todayISO, tripStatus } from '@/domain/dates';
import { nextTripStep, type NextStepKey } from '@/domain/nextStep';
import { canView } from '@/domain/permissions';
import { memoriesPath } from '@/features/memories';
import { t } from '@/i18n';
import { Button, Card, Icon, IconButton, Text, useTheme, type IconName } from '@/ui';

const STEP_ICONS: Record<NextStepKey, IconName> = {
  invite: 'person-add-outline',
  wish: 'bulb-outline',
  organize: 'calendar-outline',
  expense: 'wallet-outline',
  memories: 'images-outline',
};

const EMPTY: string[] = [];

function stepHref(key: NextStepKey, tripId: string): string {
  switch (key) {
    case 'invite':
      return `/trip/${tripId}/invite`;
    case 'wish':
      return `/trip/${tripId}/wishes`;
    case 'organize':
      return `/trip/${tripId}/wishes/organize`;
    case 'expense':
      return `/trip/${tripId}/expense/new`;
    case 'memories':
      return memoriesPath({ tripId });
  }
}

/**
 * « Prochaine étape » : UNE suggestion, au bon moment (voir `nextTripStep`). Ne compte que ce que
 * l'identité affichée voit. La croix la range pour de bon (sur ce téléphone, pour ce voyage).
 */
export function NextStepCard({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me, members } = ctx;
  const { spacing, colors, radius } = useTheme();
  const dismissed = useSession((state) => state.dismissedStepsByTrip?.[tripId] ?? EMPTY);
  const interests = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const expenses = useRows('expenses', (row) => row.tripId === tripId, [tripId]);

  const step = useMemo(
    () =>
      nextTripStep({
        status: tripStatus(trip, todayISO(new Date(), trip.timezone)),
        memberCount: members.length,
        wishCount: interests
          .filter((row) => canView(row, me.id, trip))
          .reduce((sum, row) => sum + (row.ideas?.length ?? 0) + row.wishes.length, 0),
        plannedCount: events.filter((event) => canView(event, me.id, trip)).length,
        expenseCount: expenses.filter((expense) => canView(expense, me.id, trip)).length,
        dismissed,
      }),
    [trip, members.length, interests, events, expenses, me.id, dismissed],
  );
  if (!step) return null;

  const title = t(`trip.nextStep.${step}.title`);
  return (
    // Couleur d'accent (corail) : la suggestion se distingue des raccourcis, en clair comme en sombre.
    <Card testID={`next-step-${step}`} style={{ backgroundColor: colors.accentSoft, borderColor: colors.accent, borderWidth: 1.5 }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.accent, borderRadius: radius.md }]}>
          <Icon name={STEP_ICONS[step]} size={22} color={colors.onAccent} />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="caption" tone="secondary" weight="semibold">
            {t('trip.nextStep.label')}
          </Text>
          <Text variant="headline">{title}</Text>
          <Text variant="footnote" tone="secondary">
            {t(`trip.nextStep.${step}.body`)}
          </Text>
        </View>
        <IconButton
          icon="close"
          size="sm"
          onPress={() => session.dismissStep(tripId, step)}
          accessibilityLabel={t('trip.nextStep.close')}
          testID="next-step-close"
        />
      </View>
      <Button
        title={t(`trip.nextStep.${step}.action`)}
        variant="primary"
        size="sm"
        onPress={() => router.push(stepHref(step, tripId))}
        accessibilityLabel={`${title}. ${t(`trip.nextStep.${step}.body`)}`}
        style={{ marginTop: spacing.md, alignSelf: 'flex-start' }}
        testID="next-step-action"
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
