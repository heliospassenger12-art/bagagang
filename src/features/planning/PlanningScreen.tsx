import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { deviceTimeZone, formatRelativeDay } from '@/domain/dates';
import { canView } from '@/domain/permissions';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { requestNotificationPermission, scheduleTestNotification } from '@/services/notifications';
import { syncRemindersForCurrentUser } from '@/services/reminderSync';
import {
  ActionSheet,
  EmptyState,
  Fab,
  Icon,
  IconButton,
  Screen,
  ScreenHeader,
  Text,
  useTheme,
  useToast,
  type ActionSheetAction,
} from '@/ui';

import { NotificationCard } from './NotificationCard';
import { capitalize, goBackOr, planEventPath, planningPath } from './planDisplay';
import { PlanEventCard } from './PlanEventCard';
import { buildTimeline, timelineRows, type TimelineRow } from './planModel';
import { useNotificationPermission } from './useNotificationPermission';

/** Planning du voyage : les événements visibles par l'identité affichée, jour par jour. */
export default function PlanningScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <PlanningContent ctx={ctx} />;
}

function PlanningContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const [permission, setPermission] = useNotificationPermission();
  const [asking, setAsking] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  // « Maintenant » sert à ranger les événements passés ; on le rafraîchit à chaque retour sur l'écran.
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => setNow(new Date()), []));

  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const events = useRows('planEvents', (event) => event.tripId === tripId, [tripId]);
  // Règle privé / partagé : on ne montre que ce que l'identité affichée a le droit de voir.
  const visible = useMemo(() => events.filter((event) => canView(event, me.id, trip)), [events, me.id, trip]);
  const timeline = useMemo(() => buildTimeline(visible, now), [visible, now]);
  const rows = useMemo(() => timelineRows(timeline, pastOpen), [timeline, pastOpen]);

  const enableReminders = async () => {
    if (asking) return;
    setAsking(true);
    try {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result === 'granted') {
        // L'autorisation vient d'arriver : on programme tout de suite les rappels du planning.
        await syncRemindersForCurrentUser();
        haptics.success();
        toast.show(t('planning.notif.enabled'), { tone: 'success', icon: 'notifications' });
      } else if (result === 'denied') {
        toast.show(t('planning.notif.stillDenied'), { tone: 'danger' });
      }
    } finally {
      setAsking(false);
    }
  };

  const openSettings = () => {
    if (Platform.OS === 'web') return;
    Linking.openSettings().catch((error: unknown) => console.warn('[planning] réglages inaccessibles', error));
  };

  const testNotification = async () => {
    const result = await scheduleTestNotification(5, {
      title: t('planning.notif.testTitle'),
      body: t('planning.notif.testBody'),
    });
    if (result.permission !== 'unavailable') setPermission(result.permission);
    if (result.ok) {
      haptics.success();
      // L'autorisation a pu être accordée à l'instant : les vrais rappels suivent.
      void syncRemindersForCurrentUser();
      toast.show(t('planning.notif.testScheduled'), { tone: 'success', icon: 'notifications' });
    } else if (result.permission === 'unavailable') {
      toast.show(t('planning.notif.webNote'));
    } else if (result.permission === 'granted') {
      toast.show(t('planning.notif.testFailed'), { tone: 'danger' });
    } else {
      toast.show(t('planning.notif.stillDenied'), { tone: 'danger' });
    }
  };

  const menuActions: ActionSheetAction[] = [
    { key: 'test', label: t('planning.list.testNotification'), icon: 'notifications-outline', onPress: testNotification },
  ];

  const renderRow = ({ item }: { item: TimelineRow }) => {
    if (item.kind === 'day') {
      return (
        <Text
          variant="headline"
          tone={item.past ? 'secondary' : 'default'}
          accessibilityRole="header"
          style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}
          testID={`planning-day-${item.day}`}>
          {capitalize(formatRelativeDay(item.day))}
        </Text>
      );
    }
    if (item.kind === 'pastToggle') {
      return (
        <Pressable
          onPress={() => {
            haptics.selection();
            setPastOpen((open) => !open);
          }}
          accessibilityRole="button"
          accessibilityLabel={item.open ? t('planning.list.hidePast') : t('planning.list.showPast')}
          style={[styles.pastToggle, { borderTopColor: colors.border, marginTop: spacing.xl, gap: spacing.sm }]}
          testID="planning-past-toggle">
          <Icon name="time-outline" size={18} tone="secondary" />
          <Text variant="subhead" weight="semibold" tone="secondary" style={styles.flex}>
            {tn('planning.list.past', item.count)}
          </Text>
          <Icon name={item.open ? 'chevron-up' : 'chevron-down'} size={18} tone="secondary" />
        </Pressable>
      );
    }
    const { event } = item;
    return (
      <View style={{ marginBottom: spacing.sm }}>
        <PlanEventCard
          event={event}
          deviceTz={deviceTz}
          past={item.past}
          ownerName={event.ownerId === me.id ? undefined : usersById[event.ownerId]?.name}
          onPress={() => router.push(planEventPath(tripId, event.id))}
        />
      </View>
    );
  };

  const openNew = () => router.push(`${planningPath(tripId)}/new`);

  return (
    <Screen
      padded={false}
      header={
        <ScreenHeader
          title={t('planning.title')}
          subtitle={trip.name}
          back={() => goBackOr(`/trip/${tripId}`)}
          right={
            <View style={[styles.headerRight, { gap: spacing.xs }]}>
              <IconButton
                icon="ellipsis-horizontal"
                onPress={() => setMenuOpen(true)}
                accessibilityLabel={t('planning.list.menu')}
                testID="planning-menu"
              />
              <CurrentUserChip />
            </View>
          }
        />
      }
      floating={<Fab icon="add" onPress={openNew} accessibilityLabel={t('planning.list.add')} testID="planning-add" />}
      testID="planning-screen">
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingHorizontal: spacing.lg, paddingBottom: 96 }]}
        ListHeaderComponent={
          <View>
            {permission && permission !== 'granted' ? (
              <NotificationCard
                permission={permission}
                busy={asking}
                onEnable={enableReminders}
                onOpenSettings={openSettings}
              />
            ) : null}
            {visible.length > 0 && timeline.upcoming.length === 0 ? (
              <Text variant="subhead" tone="secondary" style={{ marginTop: spacing.lg }}>
                {t('planning.list.nothingUpcoming')}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyState
              icon="calendar-outline"
              title={t('planning.list.emptyTitle')}
              message={t('planning.list.emptyMessage')}
              actionLabel={t('planning.list.add')}
              onAction={openNew}
              testID="planning-empty"
            />
          </View>
        }
      />
      <ActionSheet visible={menuOpen} onClose={() => setMenuOpen(false)} title={t('planning.title')} actions={menuActions} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  listContent: { flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center' },
  pastToggle: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderTopWidth: StyleSheet.hairlineWidth },
});
