import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { syncState, useSyncState } from '@/data/syncState';
import { errorMessage } from '@/features/common/errorMessage';
import { confirmHidden } from '@/features/position/confirmHidden';
import { t } from '@/i18n';
import { deleteAccount, isAccountAvailable, signOut } from '@/services/account';
import { syncNow } from '@/services/sync/engine';
import { Button, Card, confirm, Divider, EmptyState, Icon, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { leftToast } from './leftToast';
import { SignIn } from './SignIn';
import { SyncStatusLine } from './SyncStatusLine';

/** Arrivé par un lien d'invitation : une fois connecté, on continue vers le voyage à rejoindre. */
function toInvite() {
  const code = syncState.get().pendingInviteCode;
  if (code) router.replace({ pathname: '/join', params: { code } });
}

/**
 * « Mon compte » : connexion par e-mail avec un code (pas de mot de passe),
 * puis état de la synchronisation et déconnexion.
 */
export function AccountScreen() {
  const accountEmail = useSyncState((state) => state.accountEmail);
  const accountUserId = useSyncState((state) => state.accountUserId);
  const available = isAccountAvailable();

  return (
    <Screen scroll keyboardAvoiding header={<ScreenHeader look="account" sticker="selfie" large title={t('account.title')} back />} testID="account">
      {!available ? (
        <EmptyState sticker="selfie" title={t('account.soonTitle')} message={t('account.soonMessage')} />
      ) : accountUserId ? (
        <SignedIn email={accountEmail ?? ''} />
      ) : (
        <SignIn title={t('account.signedOutTitle')} hint={t('account.signedOutHint')} onSignedIn={toInvite} />
      )}
    </Screen>
  );
}

function SignedIn({ email }: { email: string }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const status = useSyncState((state) => state.status);

  const leave = async () => {
    const ok = await confirm({
      title: t('account.signOutConfirmTitle'),
      message: t('account.signOutConfirmMessage'),
      confirmLabel: t('account.signOut'),
      destructive: true,
    });
    if (!ok || !(await confirmHidden())) return;
    toast.show(...leftToast(await signOut()));
  };

  // Suppression du compte (exigée par Apple), après confirmation : c'est définitif.
  const remove = async () => {
    const ok = await confirm({
      title: t('account.deleteConfirmTitle'),
      message: t('account.deleteConfirmMessage'),
      confirmLabel: t('account.deleteAccount'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteAccount();
      toast.show(t('account.deleted'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <View style={{ gap: spacing.lg, marginTop: spacing.md }}>
      <Card>
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Icon name="checkmark-circle" tone="success" />
            <Text variant="headline">{t('account.signedIn')}</Text>
          </View>
          <Text tone="secondary" selectable testID="account-signed-in-email">
            {email}
          </Text>
          <SyncStatusLine />
        </View>
      </Card>
      <Button
        title={t('account.syncNow')}
        icon="sync-outline"
        variant="secondary"
        onPress={() => void syncNow()}
        loading={status === 'syncing'}
        fullWidth
        testID="account-sync-now"
      />
      <Button title={t('account.signOut')} icon="log-out-outline" variant="secondary" onPress={() => void leave()} fullWidth testID="account-sign-out" />
      {/* Plus loin et d'une autre allure : on ne supprime pas son compte en voulant se déconnecter (essai du 30/12). */}
      <View style={{ marginTop: spacing.xxl * 2, gap: spacing.sm }}>
        <Divider />
        <Pressable
          onPress={() => void remove()}
          accessibilityRole="button"
          style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.lg }}
          testID="account-delete">
          <Text variant="footnote" tone="danger">
            {t('account.deleteAccount')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
