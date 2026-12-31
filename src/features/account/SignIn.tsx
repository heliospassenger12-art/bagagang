import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useSession } from '@/data/session';
import { syncState, useSyncState } from '@/data/syncState';
import { loginCodeTimeLeft } from '@/domain/loginCode';
import { t } from '@/i18n';
import { hideAccountData, sendLoginCode, verifyLoginCode } from '@/services/account';
import { a11yState, Button, CheckCircle, confirm, Text, TextField, useTheme, useToast } from '@/ui';

import { loginErrorMessage } from './accountErrors';
import { leftToast } from './leftToast';

/**
 * La connexion par e-mail : l'adresse, puis le code reçu, sans mot de passe. Dans « Mon compte », et sous l'invitation d'un ami
 * (`JoinTripScreen`) : la page qui dit qui invite reste là pendant qu'on se connecte.
 */
export function SignIn({ title, hint, onSignedIn }: { title?: string; hint: string; onSignedIn?: () => void }) {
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
  const [ageMissing, setAgeMissing] = useState(false);

  // Le bouton reste vif : ce qui manque est dit là où cela manque (essai du 30/12 : on touchait un bouton gris sans comprendre).
  const send = async () => {
    if (busy) return;
    const noEmail = email.trim().length === 0;
    setError(noEmail ? t('account.errors.emailMissing') : undefined);
    setAgeMissing(!oldEnough);
    if (noEmail || !oldEnough) return;
    setBusy(true);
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
    if (code.trim().length < 6) {
      setError(t('account.errors.codeMissing'));
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await verifyLoginCode(email, code);
      toast.show(t('account.signedInToast'), { tone: 'success' });
      onSignedIn?.();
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
        {title ? (
          <Text variant="title2" accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        <Text tone="secondary">{step === 'email' ? hint : t('account.codeSent', { email: email.trim() })}</Text>
      </View>

      {step === 'email' ? (
        <>
          <TextField
            label={t('account.emailLabel')}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setError(undefined);
            }}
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
          <View>
            <Pressable
              onPress={() => {
                setOldEnough((value) => !value);
                setAgeMissing(false);
              }}
              accessibilityRole="checkbox"
              {...a11yState({ checked: oldEnough })}
              accessibilityLabel={t('account.ageCheck')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 }}
              testID="account-age-check">
              <CheckCircle checked={oldEnough} size={24} accessibilityLabel={t('account.ageCheck')} />
              <Text style={{ flex: 1 }}>{t('account.ageCheck')}</Text>
            </Pressable>
            {ageMissing ? (
              <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite" testID="account-age-missing">
                {t('account.errors.ageMissing')}
              </Text>
            ) : null}
          </View>
          <Button
            title={t('account.sendCode')}
            icon="mail-outline"
            onPress={() => void send()}
            loading={busy}
            fullWidth
            testID="account-send-code"
          />
          {stillHere ? <Button title={t('account.hide')} variant="ghost" onPress={() => void hide()} testID="account-hide" /> : null}
        </>
      ) : (
        <>
          <TextField
            label={t('account.codeLabel')}
            value={code}
            onChangeText={(text) => {
              setCode(text);
              setError(undefined);
            }}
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
