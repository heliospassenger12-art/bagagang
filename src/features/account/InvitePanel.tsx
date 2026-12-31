import { useEffect, useState } from 'react';
import { View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { useSyncState } from '@/data/syncState';
import { deviceTimeZone, formatDayLong, zonedDayOf } from '@/domain/dates';
import { formatInviteCode } from '@/domain/sync';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { cancelInvite, copyInviteCode, createInvite, inviteLink, inviteNeedsLink, refreshInvite, shareInviteMessage } from '@/services/onlineTrips';
import { Button, Card, confirm, Icon, Text, useTheme, useToast } from '@/ui';

import { useNameGate } from './useNameGate';

export interface InvitePanelProps {
  ctx: TripContext;
}

/**
 * Le code et le lien d'invitation d'un voyage : « Créer le lien », puis « Partager » ou « Copier ». Le lien en cours est retrouvé à chaque
 * ouverture (`syncState.invites`, relu sur le serveur) ; annulé ou trop vieux, c'est à la personne d'en créer un autre.
 * Utilisé par l'écran « Inviter ».
 * Suppose un compte connecté au nom de `ctx.me` et un voyage sans voyageur simulé.
 */
export function InvitePanel({ ctx }: InvitePanelProps) {
  const { trip, me, tripId } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const kept = useSyncState((state) => (state.strandedTripIds.includes(tripId) ? undefined : state.invites[tripId]));
  const [openedAt] = useState(() => Date.now());
  const { code = null, until = null } = kept && !(kept.until && Date.parse(kept.until) <= openedAt) ? kept : {};
  const [busy, setBusy] = useState(false);
  const { withName, sheet } = useNameGate(me);
  useEffect(() => {
    void refreshInvite(tripId);
  }, [tripId]);

  const make = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await createInvite(tripId, me.id);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const sealed = code !== null && inviteNeedsLink(tripId);

  const share = async () => {
    if (!code) return;
    const link = inviteLink(code, tripId);
    // Voyage chiffré : le code seul ne suffirait pas, on n'envoie que le lien.
    const message = sealed
      ? t('account.invite.shareLinkMessage', { name: trip.name, link })
      : t('account.invite.shareMessage', { name: trip.name, link, code: formatInviteCode(code) });
    if (!(await shareInviteMessage(message))) await copy();
  };

  const copy = async () => {
    if (!code) return;
    const text = sealed ? inviteLink(code, tripId) : formatInviteCode(code);
    if (await copyInviteCode(text)) toast.show(t(sealed ? 'account.invite.linkCopied' : 'account.invite.copied'), { tone: 'success' });
  };

  const cancel = async () => {
    const sure = await confirm({
      title: t('account.invite.cancelTitle'),
      message: t('account.invite.cancelMessage'),
      confirmLabel: t('account.invite.cancel'),
      destructive: true,
    });
    if (!sure || busy) return;
    setBusy(true);
    try {
      await cancelInvite(tripId, me.id);
      toast.show(t('account.invite.cancelled'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: spacing.lg }}>
      {code ? (
        <>
          <Card>
            {sealed ? (
              <View style={{ gap: spacing.xs }} testID="invite-sealed">
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Icon name="lock-closed-outline" tone="success" />
                  <Text variant="headline">{t('account.invite.sealedTitle')}</Text>
                </View>
                <Text variant="footnote" tone="secondary">
                  {t('account.invite.sealedHint')}
                </Text>
              </View>
            ) : (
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
            )}
            {until ? (
              <Text variant="footnote" tone="secondary" testID="invite-until">
                {t('account.invite.validUntil', { date: formatDayLong(zonedDayOf(new Date(until).toISOString(), deviceTimeZone())) })}
              </Text>
            ) : null}
          </Card>
          <Button title={t('account.invite.share')} icon="share-outline" onPress={() => void share()} fullWidth testID="invite-share" />
          <Button
            title={t(sealed ? 'account.invite.copyLink' : 'account.invite.copy')}
            icon="copy-outline"
            variant="secondary"
            onPress={() => void copy()}
            fullWidth
            testID="invite-copy"
          />
          <Button title={t('account.invite.cancel')} variant="ghost" onPress={() => void cancel()} loading={busy} fullWidth testID="invite-cancel" />
        </>
      ) : (
        <Button
          title={t('account.invite.create')}
          icon="link-outline"
          onPress={() => withName(() => void make())}
          loading={busy}
          fullWidth
          testID="invite-create"
        />
      )}
      {sheet}
    </View>
  );
}
