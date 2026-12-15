import { useRef, useState } from 'react';

import type { User } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, ListRow, Sheet, useToast } from '@/ui';

import { PaypalForm } from './PaypalForm';
import { useVisiblePaypalMe } from './useVisiblePaypalMe';

export interface MyPaypalRowProps {
  /** Identité affichée : chacun règle son propre PayPal. */
  user: User;
  /** Mode simulation : on cite le prénom au lieu de dire « Mon PayPal ». */
  asOther?: boolean;
}

/** Ligne « Mon PayPal » des Réglages, et sa feuille de saisie. */
export function MyPaypalRow({ user, asOther = false }: MyPaypalRowProps) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const pendingToast = useRef<string | null>(null);
  const handle = useVisiblePaypalMe(user, user.id);
  const title = asOther ? t('payments.settingsTitleFor', { name: user.name }) : t('payments.settingsTitle');

  return (
    <>
      <ListRow
        title={title}
        subtitle={handle ? `paypal.me/${handle}` : t('payments.settingsNone')}
        left={<Icon name="logo-paypal" tone="secondary" />}
        onPress={() => setOpen(true)}
        chevron
        accessibilityLabel={handle ? t('payments.settingsRowA11y', { handle }) : t('payments.settingsRowA11yNone')}
        testID="settings-my-paypal"
      />
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={title}
        scroll
        onClosed={() => {
          if (!pendingToast.current) return;
          toast.show(pendingToast.current, { tone: 'success' });
          pendingToast.current = null;
        }}
        testID="my-paypal-sheet">
        <PaypalForm
          key={`${user.id}-${open ? 'open' : 'closed'}`}
          user={user}
          actorId={user.id}
          current={handle}
          onDone={(result) => {
            pendingToast.current = t(result === 'saved' ? 'payments.saved' : 'payments.removed');
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}
