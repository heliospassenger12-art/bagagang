import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { todayISO, tripStatus } from '@/domain/dates';
import { nextTripStep, type NextStepKey } from '@/domain/nextStep';
import { canView, canViewMedia } from '@/domain/permissions';
import { t } from '@/i18n';
import { Button, Card, Icon, IconButton, Text, useTheme, type IconName } from '@/ui';

const STEP_ICONS: Record<NextStepKey, IconName> = {
  expense: 'wallet-outline',
  book: 'book-outline',
  memories: 'images-outline',
};

const EMPTY: string[] = [];

function stepHref(key: NextStepKey, tripId: string): string {
  switch (key) {
    case 'expense':
      return `/trip/${tripId}/expense/new`;
    case 'book':
      return `/trip/${tripId}/book`;
    case 'memories':
      return `/trip/${tripId}/albums`;
  }
}

/**
 * « À faire maintenant », pendant et après le voyage : UNE suggestion (voir `nextTripStep`). Ne compte que ce que
 * l'identité affichée voit. La croix la range pour de bon (sur ce téléphone, pour ce voyage).
 */
export function NextStepCard({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { spacing, colors, radius } = useTheme();
  const dismissed = useSession((state) => state.dismissedStepsByTrip?.[tripId] ?? EMPTY);
  const expenses = useRows('expenses', (row) => row.tripId === tripId, [tripId]);
  const albums = useRows('albums', (row) => row.tripId === tripId, [tripId]);
  const media = useRows('media', (row) => row.tripId === tripId && row.kind === 'photo', [tripId]);

  const step = useMemo(
    () =>
      nextTripStep({
        status: tripStatus(trip, todayISO(new Date(), trip.timezone)),
        expenseCount: expenses.filter((expense) => canView(expense, me.id, trip)).length,
        photoCount: media.filter((item) => canViewMedia(item, albums.find((album) => album.id === item.albumId), me.id, trip)).length,
        dismissed,
      }),
    [trip, expenses, albums, media, me.id, dismissed],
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
        variant="accent"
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
