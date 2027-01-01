import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { PosterFan } from '@/features/inspiration/PosterFan';
import { t } from '@/i18n';
import { useCountries } from '@/services/ideas';
import { Screen, ScreenHeader, StickerTile, StickerTiles, useTheme } from '@/ui';
import { familyColors } from '@/ui/familyColors';

import { trailsPath } from '@/features/trails/trailLook';

import { FlightScene } from './FlightScene';
import { zoneListPath } from './ideaPaths';
import { IdeaResults, IdeaSearchField } from './IdeaSearch';
import { useIdeaSheet } from './useIdeaSheet';
import { useLandings, type Reach, type Surprise } from './useLandings';

const NO_CODES: readonly string[] = [];
/** Le choix reste le même quand on revient. */
let lastReach: Reach = 'EU';

/** « Je cherche des idées » : on lance l'avion, il choisit ; sinon une recherche et cinq grandes tuiles. Tout mène à un voyage. */
export function IdeasScreen() {
  const { spacing } = useTheme();
  const { width } = useWindowDimensions();
  const [typed, setTyped] = useState('');
  const [reach, setReach] = useState<Reach>(lastReach);
  const pool = useLandings(reach);
  const { data: countries } = useCountries();
  const codes = useMemo(() => countries?.map((tile) => tile.code) ?? NO_CODES, [countries]);
  const { open, sheet } = useIdeaSheet();
  const searching = typed.trim().length > 1;
  const onMore = ({ more }: Surprise) => {
    if (more && typeof more === 'object' && 'place' in more) open(more);
    else if (more) router.push(more);
  };

  return (
    <Screen
      scroll
      padded={false}
      edges={searching ? ['top', 'bottom'] : ['bottom']}
      header={searching ? <ScreenHeader look="ideas" title={t('ideas.title')} back={() => setTyped('')} /> : undefined}
      testID="ideas-screen">
      {searching ? null : (
        <FlightScene
          pool={pool}
          reach={reach}
          onReach={(next) => {
            lastReach = next;
            setReach(next);
          }}
          onMore={onMore}
        />
      )}
      {/* Toujours à la même place dans la page : le clavier reste ouvert quand la scène s'efface. */}
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: searching ? 0 : spacing.lg, gap: spacing.md }}>
        <IdeaSearchField value={typed} onChange={setTyped} />
        {searching ? (
          <IdeaResults text={typed} codes={codes} />
        ) : (
          <StickerTiles>
            <StickerTile wide label={t('ideas.byMood')} hint={t('ideas.byMoodHint')} colors={familyColors.out} onPress={() => router.push('/inspiration')} testID="ideas-themes">
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <PosterFan size={width < 360 ? 46 : 74} />
              </View>
            </StickerTile>
            <StickerTile wide label={t('trails.entry')} hint={t('trails.entryHint')} colors={familyColors.relax} sticker="campfire" onPress={() => router.push(trailsPath())} testID="ideas-trails" />
            <StickerTile label={t('ideas.byCountry')} colors={familyColors.events} sticker="worldGlobe" onPress={() => router.push('/ideas/countries')} testID="ideas-countries" />
            <StickerTile label={t('ideas.sights')} colors={familyColors.eat} sticker="photographer" onPress={() => router.push(zoneListPath(null, 'sights'))} testID="ideas-sights" />
            <StickerTile label={t('ideas.odd')} colors={familyColors.fun} sticker="hotAir" onPress={() => router.push(zoneListPath(null, 'odd'))} testID="ideas-odd" />
            <StickerTile label={t('ideas.tops')} colors={familyColors.nature} sticker="sunsetIsle" onPress={() => router.push('/tops')} testID="ideas-tops" />
          </StickerTiles>
        )}
      </View>
      {sheet}
    </Screen>
  );
}
