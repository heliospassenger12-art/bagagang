import type { ExploreKey } from '@/domain/families';
import { tn } from '@/i18n';
import { familyColors } from '@/ui/familyColors';

import { familyArt, familyLabel } from './explore';
import { PictureTile } from './PictureTile';

/** L'image d'une famille d'Explorer : « Bien manger ». `count` : des rendez-vous tombent pendant le séjour. */
export function FamilyTile({ family, count = 0, onPress }: { family: ExploreKey; count?: number; onPress: () => void }) {
  const label = familyLabel(family);
  return (
    <PictureTile
      art={familyArt(family)}
      label={label}
      colors={familyColors[family]}
      count={count}
      onPress={onPress}
      accessibilityLabel={count > 0 ? `${label}. ${tn('discover.panels.during', count)}` : label}
      testID={`explore-${family}`}
    />
  );
}
