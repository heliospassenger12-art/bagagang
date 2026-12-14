import { useState } from 'react';

import { formatPhone } from '@/domain/phone';
import type { User } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, ListRow } from '@/ui';

import { PhoneSheet } from './PhoneSheet';
import { useVisiblePhone } from './useVisiblePhone';

export interface MyPhoneRowProps {
  /** Identité affichée : chacun règle son propre numéro. */
  user: User;
  /** Mode simulation (« Je suis… ») : on cite le prénom au lieu de dire « Mon numéro ». */
  asOther?: boolean;
}

/** Ligne « Mon numéro » des Réglages : affiche le numéro enregistré et ouvre la feuille pour le changer. */
export function MyPhoneRow({ user, asOther = false }: MyPhoneRowProps) {
  const [open, setOpen] = useState(false);
  const phone = useVisiblePhone(user, user.id);
  const shown = phone ? formatPhone(phone) : null;
  const title = asOther ? t('calls.form.titleFor', { name: user.name }) : t('calls.form.titleMine');

  return (
    <>
      <ListRow
        title={title}
        subtitle={shown ?? t('calls.number.none')}
        left={<Icon name="call-outline" tone="secondary" />}
        onPress={() => setOpen(true)}
        chevron
        accessibilityLabel={
          shown ? t('calls.settings.rowA11y', { phone: shown }) : t('calls.settings.rowA11yNone')
        }
        testID="settings-my-phone"
      />
      <PhoneSheet visible={open} onClose={() => setOpen(false)} user={user} title={title} />
    </>
  );
}
