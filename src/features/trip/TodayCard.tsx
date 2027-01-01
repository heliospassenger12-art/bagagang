import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { formatTime, zonedDayOf } from '@/domain/dates';
import { startTimeKnown } from '@/domain/eventTime';
import { canView } from '@/domain/permissions';
import { stayOn } from '@/domain/stayNights';
import { todayPlan } from '@/domain/todayPlan';
import type { PlanEvent } from '@/domain/types';
import { useNow, useWatching } from '@/features/live/useLiveTransit';
import { planEventPath } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { Card, Icon, PressableScale, Text, useTheme } from '@/ui';

const MINUTE = 60_000;

/** Pendant le voyage : ce que j'ai de prévu maintenant, puis juste après, et où je dors ce soir. Rien de tout cela : pas de carte. */
export function TodayCard({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { colors, spacing } = useTheme();
  const { looking } = useWatching();
  const time = useNow(MINUTE, looking);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const subgroups = useRows('subgroups', (row) => row.tripId === tripId, [tripId]);
  const plan = useMemo(() => todayPlan(events, me.id, trip, subgroups, time), [events, me.id, trip, subgroups, time]);
  const tonight = useMemo(() => stayOn(events.filter((event) => canView(event, me.id, trip)), zonedDayOf(new Date(time).toISOString(), trip.timezone)), [events, me.id, trip, time]);
  const planned = !!(plan.now || plan.next || plan.someTime);
  if (!planned && !tonight) return null;

  const timeOf = (event: PlanEvent) => (startTimeKnown(event) ? formatTime(event.startsAt, event.startTimezone) : t('planning.timeMissing'));
  const line = (event: PlanEvent, label: string, when: string, strong: boolean, testID = strong ? 'today-now' : 'today-next') => (
    <PressableScale
      onPress={() => router.push(planEventPath(tripId, event.id))}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${when} : ${event.title}`}
      style={[styles.row, { gap: spacing.md }]}
      testID={testID}>
      <View style={styles.flex}>
        <Text variant="caption" weight="semibold" tone={strong ? 'primary' : 'secondary'}>
          {`${label} · ${when}`}
        </Text>
        <Text variant={strong ? 'headline' : 'callout'} numberOfLines={2}>
          {event.title}
        </Text>
      </View>
      <Icon name="chevron-forward" size={18} tone="tertiary" />
    </PressableScale>
  );

  const rule = <View style={[styles.rule, { backgroundColor: colors.border, marginVertical: spacing.sm }]} />;
  const first = plan.someTime && !plan.now;

  return (
    <Card testID="today-card">
      {plan.now?.endsAt ? line(plan.now, t('trip.today.now'), t('trip.today.until', { time: formatTime(plan.now.endsAt, plan.now.endTimezone ?? plan.now.startTimezone) }), true) : null}
      {plan.now && plan.someTime ? rule : null}
      {plan.someTime ? line(plan.someTime, t('trip.today.first'), timeOf(plan.someTime), !plan.now, 'today-some-time') : null}
      {(plan.now || plan.someTime) && plan.next ? rule : null}
      {plan.next
        ? line(plan.next, t(plan.nextIsTomorrow ? 'trip.today.tomorrow' : plan.now || plan.someTime ? 'trip.today.next' : 'trip.today.first'), timeOf(plan.next), !plan.now && !first)
        : null}
      {planned && tonight ? rule : null}
      {tonight ? line(tonight, t('trip.today.tonight'), tonight.location.trim() || t('trip.today.stay'), false, 'today-stay') : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  rule: { height: StyleSheet.hairlineWidth },
});
