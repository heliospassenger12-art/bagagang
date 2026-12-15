import { useState } from 'react';
import { View } from 'react-native';

import { checkPaypalMe } from '@/domain/payments';
import type { ID, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setUserPaypalMe } from '@/services/users';
import { Button, Text, TextField, useTheme } from '@/ui';

export interface PaypalFormProps {
  /** Personne dont on règle le PayPal (soi-même, ou un voyageur simulé). */
  user: User;
  actorId: ID;
  current: string | null;
  onDone: (result: 'saved' | 'removed') => void;
}

/** Saisie de l'identifiant PayPal.Me : on accepte aussi un lien collé tel quel. */
export function PaypalForm({ user, actorId, current, onDone }: PaypalFormProps) {
  const { spacing } = useTheme();
  const [value, setValue] = useState(current ?? '');
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const check = checkPaypalMe(value);

  const save = async (next: string | null) => {
    if (next !== null && !check.ok) {
      setError(t('payments.formInvalid'));
      return;
    }
    setBusy(true);
    try {
      await setUserPaypalMe(user.id, next, actorId);
      haptics.success();
      onDone(next === null ? 'removed' : 'saved');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        label={t('payments.formLabel')}
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setError(undefined);
        }}
        placeholder={t('payments.formPlaceholder')}
        autoCapitalize="none"
        autoCorrect={false}
        error={error}
        helper={check.ok ? `paypal.me/${check.handle}` : t('payments.formHint')}
        testID="paypal-input"
      />
      <Button
        title={t('payments.formSave')}
        icon="checkmark"
        onPress={() => void save(value)}
        loading={busy}
        disabled={value.trim() === ''}
        fullWidth
        testID="paypal-save"
      />
      {current ? (
        <Button title={t('payments.formRemove')} variant="ghost" onPress={() => void save(null)} fullWidth testID="paypal-remove" />
      ) : (
        <Text variant="footnote" tone="tertiary" align="center">
          {t('payments.formHint')}
        </Text>
      )}
    </View>
  );
}
