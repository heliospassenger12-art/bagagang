import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useSession } from '@/data/session';
import { syncState, useSyncState } from '@/data/syncState';
import { loginCodeTimeLeft } from '@/domain/loginCode';
import { errorMessage } from '@/features/common/errorMessage';
import { confirmHidden } from '@/features/position/confirmHidden';
import { t } from '@/i18n';
import { deleteAccount, hideAccountData, isAccountAvailable, sendLoginCode, signOut, verifyLoginCode } from '@/services/account';
import { syncNow } from '@/services/sync/engine';
import {
  a11yState,
  Button,
  Card,
  CheckCircle,
  confirm,
  Divider,
  EmptyState,
  Icon,
  Screen,
  ScreenHeader,
  Text,
  TextField,
  useTheme,
  useToast,
} from '@/ui';

import { loginErrorMessage } from './accountErrors';
import { SyncStatusLine } from './SyncStatusLine';

/**
 * « Mon compte » : connexion par e-mail avec un code (pas de mot de passe),
 * puis état de la synchronisation et déconnexion.
 */
export function AccountScreen() {
  const accountEmail = useSyncState((state) => state.accountEmail);
  const accountUserId = useSyncState((state) => state.accountUserId);
  const available = isAccountAvailable();

  return (
    <Screen scroll keyboardAvoiding header={<ScreenHeader title={t('account.title')} back />} testID="account">
      {!available ? (
        <EmptyState icon="cloud-outline" title={t('account.soonTitle')} message={t('account.soonMessage')} />
      ) : accountUserId ? (
        <SignedIn email={accountEmail ?? ''} />
      ) : (
        <SignIn />
      )}
    </Screen>
  );
}

/** Ce qu'on dit après la déconnexion : caché, ou encore visible faute de place. */
function leftToast(hidden: boolean): Parameters<ReturnType<typeof useToast>['show']> {
  return hidden ? [t('account.signedOutToast'), { tone: 'success' }] : [t('account.stillVisible'), { tone: 'danger' }];
}

function SignIn() {
  const { spacing } = useTheme();
  const toast = useToast();
  const deviceUserId = useSession((state) => state.deviceUserId);
  // Déconnecté sans l'avoir demandé (session expirée) ou avec une ancienne version : ses voyages se voient encore.
  const stillHere = useSyncState((state) => state.linkedUserId !== null && state.linkedUserId === deviceUserId);
  const { link } = useLocalSearchParams<{ link?: string }>();
  const linkProblems: Record<string, string> = {
    expired: t('account.linkExpired'),
    failed: t('account.linkFailed'),
    refused: t('account.linkRefused'),
    other: t('account.errors.otherAccount'),
  };
  // `hasOwn` : une adresse fabriquée (`?link=__proto__`) ne doit rien trouver.
  const linkProblem = link && Object.hasOwn(linkProblems, link) ? linkProblems[link] : undefined;
  // Aller lire l'e-mail fait quitter l'appli, que l'iPhone recharge souvent : on reprend là où l'on en était.
  const [waiting] = useState(() => {
    const { pendingLogin } = syncState.get();
    return loginCodeTimeLeft(pendingLogin, Date.now()) > 0 ? (pendingLogin?.email ?? null) : null;
  });
  const [email, setEmail] = useState(waiting ?? '');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>(waiting ? 'code' : 'email');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  // Âge minimum (16 ans, le plus strict en Europe) : on coche, on ne demande pas la date de naissance.
  const [oldEnough, setOldEnough] = useState(waiting !== null);

  const send = async () => {
    if (busy || !oldEnough) return;
    setBusy(true);
    setError(undefined);
    try {
      await sendLoginCode(email);
      setStep('code');
      setCode('');
    } catch (failure) {
      setError(loginErrorMessage(failure, 'email'));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await verifyLoginCode(email, code);
      toast.show(t('account.signedInToast'), { tone: 'success' });
      // Arrivé par un lien d'invitation : on continue vers le voyage à rejoindre.
      if (syncState.get().pendingInviteCode) router.replace('/join');
    } catch (failure) {
      setError(loginErrorMessage(failure, 'code'));
    } finally {
      setBusy(false);
    }
  };

  const hide = async () => {
    const ok = await confirm({
      title: t('account.hideTitle'),
      message: t('account.signOutConfirmMessage'),
      confirmLabel: t('account.hideConfirm'),
      destructive: true,
    });
    if (ok) toast.show(...leftToast(await hideAccountData()));
  };

  if (!deviceUserId) return null;

  return (
    <View style={{ gap: spacing.lg, marginTop: spacing.md }}>
      <View style={{ gap: spacing.xs }}>
        <Text variant="title2" accessibilityRole="header">
          {t('account.signedOutTitle')}
        </Text>
        <Text tone="secondary">{t('account.signedOutHint')}</Text>
      </View>

      {step === 'email' ? (
        <>
          <TextField
            label={t('account.emailLabel')}
            value={email}
            onChangeText={setEmail}
            placeholder={t('account.emailPlaceholder')}
            error={error ?? linkProblem}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => void send()}
            testID="account-email"
          />
          <Pressable
            onPress={() => setOldEnough((value) => !value)}
            accessibilityRole="checkbox"
            {...a11yState({ checked: oldEnough })}
            accessibilityLabel={t('account.ageCheck')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 }}
            testID="account-age-check">
            <CheckCircle checked={oldEnough} size={24} accessibilityLabel={t('account.ageCheck')} />
            <Text style={{ flex: 1 }}>{t('account.ageCheck')}</Text>
          </Pressable>
          <Button
            title={t('account.sendCode')}
            icon="mail-outline"
            onPress={() => void send()}
            loading={busy}
            disabled={email.trim().length === 0 || !oldEnough}
            fullWidth
            testID="account-send-code"
          />
          {stillHere ? <Button title={t('account.hide')} variant="ghost" onPress={() => void hide()} testID="account-hide" /> : null}
        </>
      ) : (
        <>
          <Text tone="secondary">
            {t('account.codeSent', { email: email.trim() })}
          </Text>
          <TextField
            label={t('account.codeLabel')}
            value={code}
            onChangeText={setCode}
            placeholder="12345678"
            error={error}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={10}
            returnKeyType="done"
            onSubmitEditing={() => void verify()}
            testID="account-code"
          />
          <Button
            title={t('account.verify')}
            icon="checkmark"
            onPress={() => void verify()}
            loading={busy}
            disabled={code.trim().length < 6}
            fullWidth
            testID="account-verify"
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Button title={t('account.resend')} variant="ghost" onPress={() => void send()} disabled={busy} testID="account-resend" />
            <Button
              title={t('account.otherEmail')}
              variant="ghost"
              onPress={() => {
                setStep('email');
                setError(undefined);
              }}
              disabled={busy}
              testID="account-other-email"
            />
          </View>
        </>
      )}
    </View>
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
