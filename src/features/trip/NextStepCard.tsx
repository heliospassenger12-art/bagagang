import { router } from 'expo-router';
import { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { computeBalances, simplifyDebts } from '@/domain/balances';
import { todayISO, tripStatus } from '@/domain/dates';
import { neverOrganized, nextTripStep, type NextStepKey } from '@/domain/nextStep';
import { canView, canViewMedia } from '@/domain/permissions';
import { t } from '@/i18n';
import { DEMO_TRIP_NAME } from '@/services/demo';
import { Button, Card, Icon, IconButton, Text, useTheme, type IconName } from '@/ui';

const STEP_ICONS: Record<NextStepKey, IconName> = {
  expense: 'wallet-outline',
  settle: 'swap-horizontal-outline',
  book: 'book-outline',
  memories: 'images-outline',
  own: 'airplane-outline',
};

const EMPTY: string[] = [];

function stepHref(key: NextStepKey, tripId: string): string {
  switch (key) {
    case 'expense':
      return `/trip/${tripId}/expense/new`;
    case 'settle':
      return `/trip/${tripId}/expenses?tab=everyone`;
    case 'book':
      return `/trip/${tripId}/book`;
    case 'memories':
      return `/trip/${tripId}/albums`;
    case 'own':
      return '/trip/new';
  }
}

/**
 * « À faire maintenant », pendant et après le voyage : UNE suggestion (voir `nextTripStep`). Ne compte que ce que
 * l'identité affichée voit. La croix la range pour de bon (sur ce téléphone, pour ce voyage).
 */
export function NextStepCard({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me, members } = ctx;
  const { spacing, colors, radius } = useTheme();
  const dismissed = useSession((state) => state.dismissedStepsByTrip?.[tripId] ?? EMPTY);
  const expenses = useRows('expenses', (row) => row.tripId === tripId, [tripId]);
  const albums = useRows('albums', (row) => row.tripId === tripId, [tripId]);
  // Sur le site, les photos des autres n'arrivent jamais sur l'appareil : seules les miennes feraient un livre.
  const media = useRows(
    'media',
    (row) => row.tripId === tripId && row.kind === 'photo' && (Platform.OS !== 'web' || row.authorId === me.id),
    [tripId, me.id],
  );
  const myTrips = useRows('trips', (row) => row.createdBy === me.id, [me.id]);

  const owing = useMemo(() => {
    try {
      const common = expenses.filter((expense) => expense.visibility === 'group' && canView(expense, me.id, trip));
      return simplifyDebts(computeBalances(common, trip.memberIds, trip.baseCurrency)).some(({ from, to }) => from === me.id || to === me.id);
    } catch {
      return false; // soldes incohérents : la page des comptes l'explique
    }
  }, [expenses, trip, me.id]);

  const step = useMemo(
    () =>
      nextTripStep({
        status: tripStatus(trip, todayISO(new Date(), trip.timezone)),
        expenseCount: expenses.filter((expense) => canView(expense, me.id, trip)).length,
        owing,
        photoCount: media.filter((item) => canViewMedia(item, albums.find((album) => album.id === item.albumId), me.id, trip)).length,
        guest: neverOrganized(myTrips, me.id, DEMO_TRIP_NAME),
        dismissed,
      }),
    [trip, expenses, owing, albums, media, myTrips, me.id, dismissed],
  );
  if (!step) return null;

  const title = t(`trip.nextStep.${step}.title`);
  // Seul dans son voyage, il n'y a pas de comptes à faire entre amis.
  const body = t(step === 'expense' && members.length < 2 ? 'trip.nextStep.expense.bodySolo' : `trip.nextStep.${step}.body`);
  return (
    // Couleur d'accent (corail) : la suggestion se distingue des raccourcis, en clair comme en sombre.
    <Card testID={`next-step-${step}`} style={{ backgroundColor: colors.accentSoft, borderColor: colors.accent, borderWidth: 1.5 }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.accent, borderRadius: radius.md }]}>
          <Icon name={STEP_ICONS[step]} size={22} color={colors.onAccent} />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="caption" tone="secondary" weight="semibold">
            {t(step === 'own' ? 'trip.nextStep.after' : 'trip.nextStep.label')}
          </Text>
          <Text variant="headline">{title}</Text>
          <Text variant="footnote" tone="secondary">
            {body}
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
        variant="accent"
        size="sm"
        onPress={() => router.push(stepHref(step, tripId))}
        accessibilityLabel={`${title}. ${body}`}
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
