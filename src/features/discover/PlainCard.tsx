import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { Place, PlaceKind } from '@/domain/places';
import { Icon } from '@/ui';
import { brand } from '@/ui/brand';

import { KIND_ICONS } from './discoverDisplay';
import { kindDrawing } from './kindArt';

const { lagon, corail, soleil, sable, nuit } = brand.colors;

type Look = { ground: string; disc: string; ink: string };

const TABLE: Look = { ground: corail, disc: soleil, ink: nuit };
const OUTDOORS: Look = { ground: soleil, disc: sable, ink: nuit };
const CITY: Look = { ground: lagon, disc: soleil, ink: nuit };

/** À table : corail ; dehors : soleil ; tout le reste (visites, sorties, boutiques) : lagon. */
const LOOKS: Partial<Record<PlaceKind, Look>> = {
  restaurant: TABLE,
  pizzeria: TABLE,
  streetFood: TABLE,
  gelateria: TABLE,
  cafe: TABLE,
  bar: TABLE,
  market: TABLE,
  park: OUTDOORS,
  viewpoint: OUTDOORS,
  beach: OUTDOORS,
  waterSport: OUTDOORS,
  harbor: OUTDOORS,
  themePark: OUTDOORS,
  zoo: OUTDOORS,
};

/** Une idée sans photo libre : le dessin BagaGang de son genre (l'écran le marque « Illustration »), sinon son icône en grand. Jamais une fausse photo.
 * Elle attend un instant : la photo est souvent en chemin. */
export function PlainCard({ place }: { place: Pick<Place, 'id' | 'kind' | 'topKind' | 'name'> }) {
  const look = LOOKS[place.kind] ?? CITY;
  const drawing = kindDrawing(place);
  return (
    <Animated.View entering={FadeIn.delay(300).duration(200)} style={[StyleSheet.absoluteFill, styles.box, { backgroundColor: look.ground }]} testID="swipe-plain-card" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {drawing ? (
        <Image source={drawing.full} style={styles.drawing} resizeMode="cover" accessibilityIgnoresInvertColors />
      ) : (
        <>
          <View style={[styles.halo, { borderColor: look.disc }]} />
          <View style={[styles.halo, styles.wide, { borderColor: look.disc }]} />
          <View style={[styles.disc, { backgroundColor: look.disc }]}>
            <Icon name={KIND_ICONS[place.kind]} size={84} color={look.ink} />
          </View>
        </>
      )}
    </Animated.View>
  );
}

const DISC = 168;

const styles = StyleSheet.create({
  // Le bas de la carte porte le nom du lieu : le dessin se centre au-dessus.
  box: { alignItems: 'center', justifyContent: 'center', paddingBottom: 120, overflow: 'hidden' },
  drawing: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: DISC + 72, height: DISC + 72, borderRadius: DISC, borderWidth: 3, opacity: 0.45, top: '50%', marginTop: -(DISC + 72) / 2 - 60 },
  wide: { width: DISC + 168, height: DISC + 168, marginTop: -(DISC + 168) / 2 - 60, opacity: 0.2 },
});
