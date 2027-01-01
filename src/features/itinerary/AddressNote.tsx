import type { ID, ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { Text } from '@/ui';

import { useSearchableAddress } from './useAddressSearch';

export interface AddressNoteProps {
  /** Les adresses que les boutons d'à côté feraient chercher (départ, arrivée). */
  texts: readonly [string, string?];
  /** Le jour de l'étape : dans un road trip, il dit la ville. */
  day: ISODate | null;
  /** Mon étape, quand c'est un logement : hors de France, seule une location peut être cherchée. */
  stepId?: ID | null;
  testID?: string;
}

/**
 * La phrase à mettre JUSTE à côté de « Placer sur la carte » : ce toucher envoie l'adresse au service de l'État, ou à OpenStreetMap
 * pour une location hors de France. Absente quand rien ne
 * partirait (dans l'app, adresse de proches hors de France, texte qui n'est pas une adresse). Un écran qui l'affiche le dit à `PointChooser` (`noted`).
 */
export function AddressNote({ texts: [first, second = ''], day, stepId = null, testID = 'address-note' }: AddressNoteProps) {
  const start = useSearchableAddress(first, day, stepId);
  const end = useSearchableAddress(second, day, stepId);
  if (!start && !end) return null;
  return (
    <Text variant="caption" tone="tertiary" testID={testID}>
      {t((start ?? end)?.abroad ? 'itinerary.point.toOsm' : 'itinerary.point.toState')}
    </Text>
  );
}
