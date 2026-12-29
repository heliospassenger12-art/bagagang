import { router } from 'expo-router';
import { View } from 'react-native';

import { t } from '@/i18n';
import { EmptyState, memoryColors, StickerTile, StickerTiles, StickerTop, useTheme } from '@/ui';

import { TripsBoard } from './TripsBoard';
import { useMyTrips } from './useMyTrips';

/** « Mes anciens voyages » (`/past`, une pochette du carrousel) : les voyages terminés, puis leurs photos et cartes. */
export function PastTripsScreen() {
  const { spacing } = useTheme();
  const mine = useMyTrips();
  const none = mine.past.length === 0;
  return (
    <TripsBoard
      when="past"
      mine={mine}
      testID="past-trips"
      edges={['bottom']}
      top={
        <>
          <StickerTop title={t('onboarding.ways.past.title')} colors={memoryColors.past} sticker="worldGlobe" />
          {none ? <EmptyState sticker="trunk" title={t('home.noPast')} message={t('home.noPastHint')} style={{ paddingTop: spacing.xxl }} testID="past-empty" /> : <View style={{ height: spacing.lg }} />}
        </>
      }
      bottom={
        none ? null : (
          <View style={{ marginHorizontal: spacing.lg, marginTop: spacing.xs }}>
            <StickerTiles>
              <StickerTile wide label={t('home.memories')} hint={t('home.memoriesHint')} colors={memoryColors.films} sticker="scrapbook" onPress={() => router.push('/memories')} testID="open-memories" />
            </StickerTiles>
          </View>
        )
      }
    />
  );
}
