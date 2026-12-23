import { useRef, useState } from 'react';
import { View } from 'react-native';

import type { User } from '@/domain/types';
import { isUnnamed } from '@/domain/users';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { renameUser } from '@/services/users';
import { Button, Sheet, Text, TextField, useTheme, useToast } from '@/ui';

/**
 * Prénom passé à la première ouverture : on le demande au moment où d'autres vont le lire (inviter, rejoindre).
 * `withName(action)` fait l'action tout de suite si le prénom est connu ; `sheet` est à poser dans l'écran.
 */
export function useNameGate(me: User | null | undefined) {
  const { spacing } = useTheme();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const pending = useRef<(() => void) | null>(null);
  const next = useRef<(() => void) | null>(null);

  const withName = (action: () => void) => {
    if (!isUnnamed(me)) {
      action();
      return;
    }
    next.current = null;
    pending.current = action;
    setOpen(true);
  };

  const save = async () => {
    if (!me || name.trim() === '') return;
    try {
      await renameUser(me.id, name, me.id);
      // La suite attend que la feuille soit fermée (une autre fenêtre peut s'ouvrir).
      next.current = pending.current;
      setOpen(false);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const sheet = (
    <Sheet
      visible={open}
      onClose={() => setOpen(false)}
      onClosed={() => {
        const action = next.current;
        next.current = null;
        action?.();
      }}
      title={t('onboarding.askName.title')}
      footer={<Button title={t('onboarding.askName.save')} onPress={() => void save()} disabled={name.trim() === ''} fullWidth testID="ask-name-save" />}
      testID="ask-name">
      <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
        <Text tone="secondary">{t('onboarding.askName.hint')}</Text>
        <TextField
          value={name}
          onChangeText={setName}
          placeholder={t('onboarding.namePlaceholder')}
          accessibilityLabel={t('onboarding.namePlaceholder')}
          maxLength={30}
          autoCapitalize="words"
          autoComplete="given-name"
          textContentType="givenName"
          autoCorrect={false}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => void save()}
          testID="ask-name-input"
        />
      </View>
    </Sheet>
  );
  return { withName, sheet };
}
