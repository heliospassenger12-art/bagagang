import { router } from 'expo-router';
import { View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/ui';

import { placePath } from './discoverDisplay';
import { familyPath } from './explore';
import { PlaceShelf } from './PlaceShelf';
import { useDiscoverData } from './useDiscoverData';
import { useShelves } from './useShelves';

/**
 * « À ne pas manquer » sur la page du voyage : quelques lieux en photos, à faire défiler. Le même rayon que dans Explorer : les mieux
 * classés pour le groupe, tout près d'abord, jamais de partenaire mis en avant. Rien ne s'affiche pour une ville sans lieux connus.
 */
export function MustSeeStrip({ ctx }: { ctx: TripContext }) {
  const { tripId } = ctx;
  const { spacing } = useTheme();
  const data = useDiscoverData(ctx);
  const shelf = useShelves(ctx, data).find(({ key }) => key === 'see');
  if (!shelf) return null;
  return (
    <View style={{ marginTop: spacing.xl, marginBottom: spacing.md }}>
      <PlaceShelf
        title={t('discover.mustSee.title')}
        places={shelf.places}
        from={data.from}
        onOpen={(id) => router.push(placePath(tripId, id))}
        onAll={() => router.push(familyPath(tripId, 'see'))}
        testID="trip-must-see"
        cardTestID={(id) => `must-see-${id}`}
      />
    </View>
  );
}
