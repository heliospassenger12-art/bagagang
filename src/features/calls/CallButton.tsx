import { useState } from 'react';

import type { User } from '@/domain/types';
import { t } from '@/i18n';
import { IconButton } from '@/ui';

import { CallSheet } from './CallSheet';
import { useVisiblePhone } from './useVisiblePhone';

export interface CallButtonProps {
  /** Voyageur à appeler. */
  person: User;
  /** Identité affichée. */
  viewer: User;
}

/**
 * Bouton « téléphone » d'un participant : ouvre la feuille « Appeler <prénom> ».
 * Coloré quand un numéro est enregistré, discret sinon (la feuille propose alors de l'ajouter).
 */
export function CallButton({ person, viewer }: CallButtonProps) {
  const [open, setOpen] = useState(false);
  const phone = useVisiblePhone(person, viewer.id);

  return (
    <>
      <IconButton
        icon={phone ? 'call' : 'call-outline'}
        tone={phone ? 'primary' : 'secondary'}
        filled
        onPress={() => setOpen(true)}
        haptic="selection"
        accessibilityLabel={t(phone ? 'calls.open' : 'calls.openNoNumber', { name: person.name })}
        testID={`call-${person.name}`}
      />
      <CallSheet visible={open} onClose={() => setOpen(false)} viewer={viewer} person={person} />
    </>
  );
}
