import { useState } from 'react';

import type { User } from '@/domain/types';
import { t } from '@/i18n';
import { IconButton } from '@/ui';

import { CallSheet } from './CallSheet';

export interface TripCallButtonProps {
  /** Identité affichée. */
  viewer: User;
  /** Participants du voyage (l'identité affichée est retirée de la liste ici). */
  members: User[];
}

/**
 * Bouton d'appel d'un en-tête (chat) : « Qui appeler ? » puis la même feuille que partout.
 * Avec un seul compagnon de voyage, on passe directement à lui.
 */
export function TripCallButton({ viewer, members }: TripCallButtonProps) {
  const [open, setOpen] = useState(false);
  const others = members.filter((user) => user.id !== viewer.id);
  const only = others.length === 1 ? others[0] : undefined;

  return (
    <>
      <IconButton
        icon="call-outline"
        onPress={() => setOpen(true)}
        haptic="selection"
        accessibilityLabel={t('calls.picker.open')}
        testID="trip-call"
      />
      <CallSheet visible={open} onClose={() => setOpen(false)} viewer={viewer} person={only} people={others} />
    </>
  );
}
