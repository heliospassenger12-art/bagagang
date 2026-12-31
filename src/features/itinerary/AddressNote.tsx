import type { ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { Text } from '@/ui';

import { useSearchableAddress } from './useAddressSearch';

export interface AddressNoteProps {
  /** Les adresses que les boutons d'à côté feraient chercher (départ, arrivée). */
  texts: readonly [string, string?];
  /** Le jour de l'étape : dans un road trip, il dit la ville. */
  day: ISODate | null;
  testID?: string;
}

/**
 * La phrase à mettre JUSTE à côté de « Placer sur la carte » : ce toucher envoie l'adresse au service de l'État. Absente quand rien ne
 * partirait (dans l'app, hors de France, texte qui n'est pas une adresse). Un écran qui l'affiche le dit à `PointChooser` (`noted`).
 */
export function AddressNote({ texts: [first, second = ''], day, testID = 'address-note' }: AddressNoteProps) {
  const start = useSearchableAddress(first, day);
  const end = useSearchableAddress(second, day);
  if (!start && !end) return null;
  return (
    <Text variant="caption" tone="tertiary" testID={testID}>
      {t('itinerary.point.toState')}
    </Text>
  );
}
