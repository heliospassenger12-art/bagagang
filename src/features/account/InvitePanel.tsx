import { useState } from 'react';
import { View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { formatInviteCode } from '@/domain/sync';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { copyInviteCode, createInvite, inviteLink, shareInviteMessage } from '@/services/onlineTrips';
import { Button, Card, Text, useTheme, useToast } from '@/ui';

import { useNameGate } from './useNameGate';

export interface InvitePanelProps {
  ctx: TripContext;
  /** Création du voyage : l'écran a déjà son bouton principal, ceux d'ici restent discrets. */
  quiet?: boolean;
  onCreated?: () => void;
}

/**
 * Le code et le lien d'invitation d'un voyage : « Créer le lien », puis « Partager » ou « Copier ».
 * Utilisé par l'écran « Inviter » et par l'étape « Qui vient ? » du premier voyage.
 * Suppose un compte connecté au nom de `ctx.me` et un voyage sans voyageur simulé.
 */
export function InvitePanel({ ctx, quiet = false, onCreated }: InvitePanelProps) {
  const { trip, me, tripId } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { withName, sheet } = useNameGate(me);
  const make = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setCode(await createInvite(tripId, me.id));
      onCreated?.();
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
      link: inviteLink(code),
      code: formatInviteCode(code),
    });
    if (!(await shareInviteMessage(message))) await copy();
  };

  const copy = async () => {
    if (!code) return;
    if (await copyInviteCode(formatInviteCode(code))) toast.show(t('account.invite.copied'), { tone: 'success' });
  };

  return (
    <View style={{ gap: spacing.lg }}>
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
          <Button title={t('account.invite.share')} icon="share-outline" variant={quiet ? 'tonal' : 'primary'} onPress={() => void share()} fullWidth testID="invite-share" />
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
          variant={quiet ? 'secondary' : 'primary'}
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
