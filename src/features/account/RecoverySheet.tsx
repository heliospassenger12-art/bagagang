import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useSyncState } from '@/data/syncState';
import { formatRecoveryCode } from '@/domain/sealing';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { copyRecoveryCode, enterRecoveryCode, markCodeNoted, newCode } from '@/services/recovery';
import { Button, Card, confirm, Sheet, Text, TextField, useTheme, useToast } from '@/ui';

export interface RecoverySheetProps {
  visible: boolean;
  onClose: () => void;
}

/** Code de secours : le lire et le noter, ou (sur un nouveau téléphone) le taper pour rouvrir ses voyages. */
export function RecoverySheet({ visible, onClose }: RecoverySheetProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const locked = useSyncState((state) => state.keyringLocked);
  const code = useSyncState((state) => state.recoveryCode);
  const noted = useSyncState((state) => state.recoveryNoted);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [joining, setJoining] = useState(false);

  const run = async (action: () => Promise<void>, done: () => void) => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await action();
      done();
    } catch (failure) {
      const message = errorMessage(failure, { invalid: t('account.recovery.wrong'), forbidden: t('account.recovery.changed') });
      if (locked) setError(message);
      else toast.show(message, { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const unlock = () =>
    run(
      () => enterRecoveryCode(input),
      () => {
        setInput('');
        toast.show(t('account.recovery.unlocked'), { tone: 'success' });
        onClose();
      },
    );

  const renew = async () => {
    const sure = await confirm({
      title: t('account.recovery.renewTitle'),
      message: t(locked ? 'account.recovery.renewLockedMessage' : 'account.recovery.renewMessage'),
      confirmLabel: t('account.recovery.renew'),
      destructive: true,
    });
    if (sure) await run(newCode, () => undefined);
  };

  const copy = async () => {
    if (await copyRecoveryCode()) toast.show(t('account.recovery.copied'), { tone: 'success' });
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={() => {
        if (joining) router.push('/join');
        setJoining(false);
      }}
      title={t('account.recovery.title')}
      scroll
      testID="recovery">
      <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
        {locked || !code ? (
          <>
            <Text tone="secondary">{t('account.recovery.enterHint')}</Text>
            <TextField
              label={t('account.recovery.title')}
              value={input}
              onChangeText={(text) => {
                setInput(text);
                setError(undefined);
              }}
              placeholder={t('account.recovery.placeholder')}
              error={error}
              autoCapitalize="characters"
              autoCorrect={false}
              onSubmitEditing={() => void unlock()}
              testID="recovery-input"
            />
            <Button
              title={t('account.recovery.unlock')}
              icon="lock-open-outline"
              onPress={() => void unlock()}
              loading={busy}
              disabled={input.trim() === ''}
              fullWidth
              testID="recovery-unlock"
            />
            {/* Le lien d'invitation contient la clé du voyage : il le rouvre aussi, sans aucun code. */}
            <Button
              title={t('account.recovery.useLink')}
              icon="link-outline"
              variant="tonal"
              onPress={() => {
                setJoining(true);
                onClose();
              }}
              fullWidth
              testID="recovery-link"
            />
            <Button title={t('account.recovery.lost')} variant="ghost" onPress={() => void renew()} fullWidth testID="recovery-lost" />
          </>
        ) : (
          <>
            {(['why', 'how', 'lose', 'keep'] as const).map((part) => (
              <View key={part} style={{ gap: spacing.xs }}>
                <Text variant="headline">{t(`account.recovery.${part}Title`)}</Text>
                <Text tone="secondary">{t(`account.recovery.${part}`)}</Text>
              </View>
            ))}
            <Card>
              <Text variant="title" weight="bold" align="center" selectable testID="recovery-code">
                {formatRecoveryCode(code)}
              </Text>
            </Card>
            <Button title={t('account.recovery.copy')} icon="copy-outline" variant="secondary" onPress={() => void copy()} fullWidth testID="recovery-copy" />
            <Button
              title={t(noted ? 'common.close' : 'account.recovery.noted')}
              icon="checkmark"
              onPress={() => {
                markCodeNoted();
                onClose();
              }}
              fullWidth
              testID="recovery-noted"
            />
            <Button title={t('account.recovery.renew')} variant="ghost" onPress={() => void renew()} loading={busy} fullWidth testID="recovery-renew" />
          </>
        )}
      </View>
    </Sheet>
  );
}
