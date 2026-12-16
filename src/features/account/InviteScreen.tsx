import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useTripContext } from '@/data/hooks';
import { useIsTripOnline, useSyncState } from '@/data/syncState';
import { formatInviteCode, inviteAppLink } from '@/domain/sync';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { copyInviteCode, createInvite, shareInviteMessage, simulatedMembersOf } from '@/services/onlineTrips';
import { Button, Card, EmptyState, Icon, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { SyncStatusLine } from './SyncStatusLine';

/** « Inviter » : un code et un lien à envoyer à ses amis pour qu'ils rejoignent le voyage. */
export default function InviteScreen() {
  const ctx = useTripContext();
  const { spacing } = useTheme();
  const toast = useToast();
  const accountUserId = useSyncState((state) => state.accountUserId);
  const online = useIsTripOnline(ctx?.tripId ?? '');
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const header = <ScreenHeader title={t('account.invite.title')} back />;
  if (!ctx) return <Screen header={header} testID="invite" />;
  const { trip, me, tripId } = ctx;

  if (!accountUserId || accountUserId !== me.id) {
    return (
      <Screen header={header} testID="invite">
        <EmptyState
          icon="person-circle-outline"
          title={t('account.invite.title')}
          message={t('account.invite.needAccount')}
          actionLabel={t('account.invite.signIn')}
          onAction={() => router.push('/account')}
        />
      </Screen>
    );
  }

  const demo = simulatedMembersOf(tripId);
  if (demo.length > 0) {
    const names = demo.map((id) => ctx.usersById[id]?.name ?? '?').join(', ');
    return (
      <Screen header={header} testID="invite">
        <EmptyState
          icon="people-outline"
          title={t('account.invite.demoTitle')}
          message={t('account.invite.demoMessage', { names })}
          actionLabel={t('account.invite.editTrip')}
          onAction={() => router.push(`/trip/${tripId}/edit`)}
        />
      </Screen>
    );
  }

  const make = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setCode(await createInvite(tripId, me.id));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!code) return;
    const message = t('account.invite.shareMessage', {
      name: trip.name,
      link: inviteAppLink(code),
      code: formatInviteCode(code),
    });
    if (!(await shareInviteMessage(message))) await copy();
  };

  const copy = async () => {
    if (!code) return;
    if (await copyInviteCode(formatInviteCode(code))) toast.show(t('account.invite.copied'), { tone: 'success' });
  };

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
              <SyncStatusLine />
            </View>
          </Card>
        ) : null}

        {code ? (
          <>
            <Card>
              <View style={{ alignItems: 'center', gap: spacing.xs }}>
                <Text variant="subhead" tone="secondary">
                  {t('account.invite.codeLabel')}
                </Text>
                <Text
                  variant="largeTitle"
                  weight="bold"
                  selectable
                  accessibilityLabel={t('account.invite.codeA11y', { code: code.split('').join(' ') })}
                  testID="invite-code">
                  {formatInviteCode(code)}
                </Text>
              </View>
            </Card>
            <Button title={t('account.invite.share')} icon="share-outline" onPress={() => void share()} fullWidth testID="invite-share" />
            <Button
              title={t('account.invite.copy')}
              icon="copy-outline"
              variant="secondary"
              onPress={() => void copy()}
              fullWidth
              testID="invite-copy"
            />
          </>
        ) : (
          <Button
            title={t('account.invite.create')}
            icon="link-outline"
            onPress={() => void make()}
            loading={busy}
            fullWidth
            testID="invite-create"
          />
        )}
      </View>
    </Screen>
  );
}
