import { router } from 'expo-router';
import { Platform, View } from 'react-native';

import { useTripContext } from '@/data/hooks';
import { useIsTripOnline, useSyncState } from '@/data/syncState';
import { useFilesReach } from '@/features/common/useSharedFiles';
import { PlannedGuestsCard } from '@/features/trip/PlannedGuestsCard';
import { t } from '@/i18n';
import { simulatedMembersOf } from '@/services/onlineTrips';
import { Card, EmptyState, Icon, Screen, ScreenHeader, Text, useTheme } from '@/ui';

import { InvitePanel } from './InvitePanel';
import { RecoveryRow } from './RecoveryRow';
import { SyncStatusLine } from './SyncStatusLine';

/** « Inviter » : un code et un lien à envoyer à ses amis pour qu'ils rejoignent le voyage. */
export default function InviteScreen() {
  const ctx = useTripContext();
  const { spacing } = useTheme();
  const accountUserId = useSyncState((state) => state.accountUserId);
  const online = useIsTripOnline(ctx?.tripId ?? '');
  const reach = useFilesReach(ctx?.tripId ?? '');

  const header = <ScreenHeader look="gang" sticker="crew" large title={t('account.invite.title')} back />;
  if (!ctx) return <Screen header={header} testID="invite" />;
  const { me, tripId } = ctx;

  if (!accountUserId || accountUserId !== me.id) {
    return (
      <Screen scroll header={header} testID="invite">
        <EmptyState
          sticker="crew"
          title={t('account.invite.title')}
          message={t('account.invite.needAccount')}
          actionLabel={t('account.invite.signIn')}
          onAction={() => router.push('/account')}
        />
        <PlannedGuestsCard ctx={ctx} />
      </Screen>
    );
  }

  const demo = simulatedMembersOf(tripId);
  if (demo.length > 0) {
    const names = demo.map((id) => ctx.usersById[id]?.name ?? '?').join(', ');
    return (
      <Screen scroll header={header} testID="invite">
        <EmptyState
          sticker="crew"
          title={t('account.invite.demoTitle')}
          message={t('account.invite.demoMessage', { names })}
          actionLabel={t('account.invite.editTrip')}
          onAction={() => router.push(`/trip/${tripId}/edit`)}
        />
        <PlannedGuestsCard ctx={ctx} />
      </Screen>
    );
  }

  return (
    <Screen scroll header={header} testID="invite">
      <View style={{ gap: spacing.lg, marginTop: spacing.md }}>
        {online ? (
          <Card>
            <View style={{ gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Icon name="cloud-done-outline" tone="success" />
                <Text variant="headline">{t('account.invite.online')}</Text>
              </View>
              <Text variant="footnote" tone="secondary">
                {t('account.invite.onlineHint')}
              </Text>
              {Platform.OS === 'web' ? (
                <Text variant="footnote" tone="secondary">
                  {t(reach === 'stays' ? 'account.invite.onlineHintStays' : 'account.invite.onlineHintWeb')}
                </Text>
              ) : null}
              <SyncStatusLine />
            </View>
          </Card>
        ) : null}

        <InvitePanel ctx={ctx} />
        {online ? <RecoveryRow kind="reminder" /> : null}
        <PlannedGuestsCard ctx={ctx} />
      </View>
    </Screen>
  );
}
