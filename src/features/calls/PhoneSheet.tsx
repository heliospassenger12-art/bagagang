import { useRef } from 'react';
import { View } from 'react-native';

import type { User } from '@/domain/types';
import { t } from '@/i18n';
import { Sheet, Text, useTheme, useToast } from '@/ui';

import { PhoneForm } from './PhoneForm';
import { useVisiblePhone } from './useVisiblePhone';

export interface PhoneSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Personne qui règle SON numéro. */
  user: User;
  /** Titre de la feuille (par défaut « Mon numéro »). */
  title?: string;
}

/** Feuille « Mon numéro » des Réglages. */
export function PhoneSheet({ visible, onClose, user, title }: PhoneSheetProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const phone = useVisiblePhone(user, user.id);
  // Le message de confirmation part une fois la feuille refermée : avant, il serait caché dessous.
  const pendingToast = useRef<string | null>(null);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title ?? t('calls.form.titleMine')}
      scroll
      onClosed={() => {
        if (!pendingToast.current) return;
        toast.show(pendingToast.current, { tone: 'success' });
        pendingToast.current = null;
      }}
      testID="my-phone-sheet">
      <View style={{ gap: spacing.md }}>
        <Text variant="footnote" tone="secondary">
          {t('calls.number.privacyMe')}
        </Text>
        {/* `key` : le champ repart du numéro enregistré à chaque ouverture. */}
        <PhoneForm
          key={`${user.id}-${visible ? 'open' : 'closed'}`}
          user={user}
          actorId={user.id}
          currentPhone={phone}
          onDone={(result) => {
            pendingToast.current = t(result === 'saved' ? 'calls.form.saved' : 'calls.form.removed');
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}
