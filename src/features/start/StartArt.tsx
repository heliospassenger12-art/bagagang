import { Image, StyleSheet, View } from 'react-native';

import { Suitcase } from '@/features/launch/Suitcase';
import { Traveler, TRAVELER_HEIGHT, TRAVELER_WIDTH, type TravelerId } from '@/features/launch/Traveler';
import { COVERS, Icon, ONBOARDING_IMAGES, PaperPlane, type IconName } from '@/ui';
import { brand } from '@/ui/brand';

/** Une image par idée : organiser, importer, chercher, choisir (glisser), programmer, partager. */
export type StartArtKey = 'organize' | 'import' | 'ideas' | 'swipe' | 'program' | 'private';

/**
 * Les illustrations du départ (première ouverture, accueil, tutoriel), composées avec ce que l'app a déjà : voyageurs,
 * valise, avion en papier, couvertures. Décor seulement : rien à lire, donc rien pour VoiceOver. Mêmes couleurs en
 * clair et en sombre. `height` donne la taille ; la largeur est celle du cadre.
 */
export function StartArt({ art, height }: { art: StartArtKey; height: number }) {
  return (
    <View style={[styles.frame, { height, backgroundColor: BACKGROUND[art] }]} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {art === 'organize' ? <Gang height={height * 0.76} /> : null}
      {art === 'import' ? <Bookings size={height} /> : null}
      {art === 'ideas' ? <Image source={COVERS.nature} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      {art === 'swipe' ? <Swipe size={height} /> : null}
      {art === 'program' ? <Program size={height} /> : null}
      {art === 'private' ? <Image source={ONBOARDING_IMAGES[1]} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
    </View>
  );
}

const BACKGROUND: Record<StartArtKey, string> = {
  organize: brand.colors.creme,
  import: brand.colors.lagon,
  ideas: brand.colors.lagon,
  swipe: brand.colors.creme,
  program: brand.colors.lagon,
  private: brand.colors.creme,
};

/** Deux voyageurs et leur valise, debout sur la même ligne. */
export function Gang({ height, people = ['curly', 'beard'] }: { height: number; people?: readonly TravelerId[] }) {
  const width = (height / TRAVELER_HEIGHT) * TRAVELER_WIDTH;
  const bag = height * 0.44;
  return (
    <View style={styles.gang}>
      <Traveler id={people[0] as TravelerId} width={width} />
      <View style={{ marginHorizontal: -width * 0.06 }}>
        <Suitcase width={bag * 0.8} height={bag} body={brand.colors.corail} ink={brand.colors.nuit} sticker={brand.colors.soleil} />
      </View>
      {people.slice(1).map((id) => (
        <Traveler key={id} id={id} width={width} />
      ))}
    </View>
  );
}

/** Un billet et une réservation d'hôtel qui arrivent par avion en papier. */
function Bookings({ size }: { size: number }) {
  return (
    <>
      <View style={{ position: 'absolute', top: size * 0.1, right: size * 0.1 }}>
        <PaperPlane size={size * 0.26} color={brand.colors.sable} />
      </View>
      <Slip size={size} icon="airplane" tint={brand.colors.lagon} style={{ transform: [{ rotate: '-8deg' }, { translateY: size * 0.02 }] }} />
      <Slip size={size} icon="bed" tint={brand.colors.corail} style={{ marginTop: -size * 0.06, transform: [{ rotate: '5deg' }, { translateX: size * 0.08 }] }} />
    </>
  );
}

function Slip({ size, icon, tint, style }: { size: number; icon: IconName; tint: string; style: object }) {
  return (
    <View style={[styles.slip, { width: size * 0.62, height: size * 0.26, borderRadius: size * 0.06, paddingHorizontal: size * 0.06, gap: size * 0.05 }, style]}>
      <Icon name={icon} size={size * 0.14} color={tint} />
      <View style={{ flex: 1, gap: size * 0.03 }}>
        <View style={[styles.line, { height: size * 0.035, width: '90%', backgroundColor: brand.colors.nuit }]} />
        <View style={[styles.line, { height: size * 0.03, width: '60%', backgroundColor: tint, opacity: 0.6 }]} />
      </View>
    </View>
  );
}

/** Une carte qu'on fait glisser, avec ses deux boutons. */
function Swipe({ size }: { size: number }) {
  const card = { width: size * 0.6, height: size * 0.66, borderRadius: size * 0.08 };
  return (
    <>
      <Image source={COVERS.beach} resizeMode="cover" style={[styles.behind, card, { transform: [{ rotate: '-7deg' }, { translateX: -size * 0.06 }] }]} />
      <Image source={COVERS.food} resizeMode="cover" style={[card, { transform: [{ rotate: '6deg' }, { translateX: size * 0.05 }, { translateY: -size * 0.05 }] }]} />
      <View style={[styles.buttons, { bottom: size * 0.05, gap: size * 0.12 }]}>
        <Dot size={size * 0.19} icon="close" color={brand.colors.nuit} />
        <Dot size={size * 0.19} icon="heart" color={brand.colors.corail} />
      </View>
    </>
  );
}

function Dot({ size, icon, color }: { size: number; icon: IconName; color: string }) {
  return (
    <View style={[styles.dot, { width: size, height: size, borderRadius: size / 2 }]}>
      <Icon name={icon} size={size * 0.55} color={color} />
    </View>
  );
}

const DAY: readonly { icon: IconName; tint: string; tall: number; shift: number }[] = [
  { icon: 'cafe', tint: brand.colors.soleil, tall: 0.15, shift: 0 },
  { icon: 'walk', tint: brand.colors.corail, tall: 0.27, shift: 0.12 },
  { icon: 'restaurant', tint: brand.colors.lagon, tall: 0.17, shift: 0 },
];

/** Une journée : trois moments, l'un sous l'autre. */
function Program({ size }: { size: number }) {
  return (
    <View style={[styles.page, { width: size * 0.92, borderRadius: size * 0.07, padding: size * 0.06, gap: size * 0.035 }]}>
      {DAY.map((moment) => (
        <View
          key={moment.icon}
          style={[styles.moment, { height: size * moment.tall, marginLeft: size * moment.shift, borderRadius: size * 0.04, borderLeftWidth: size * 0.022, borderLeftColor: moment.tint, paddingHorizontal: size * 0.05 }]}>
          <Icon name={moment.icon} size={size * 0.1} color={brand.colors.nuit} />
          <View style={[styles.line, { height: size * 0.03, width: size * 0.32, marginLeft: size * 0.05, backgroundColor: brand.colors.nuit, opacity: 0.55 }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  image: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  gang: { flexDirection: 'row', alignItems: 'flex-end' },
  slip: { flexDirection: 'row', alignItems: 'center', backgroundColor: brand.colors.sable },
  line: { borderRadius: 99 },
  behind: { position: 'absolute', opacity: 0.85 },
  buttons: { position: 'absolute', flexDirection: 'row' },
  dot: { alignItems: 'center', justifyContent: 'center', backgroundColor: brand.colors.sable, borderWidth: 1, borderColor: brand.colors.creme },
  page: { backgroundColor: brand.colors.sable },
  moment: { flexDirection: 'row', alignItems: 'center', backgroundColor: brand.colors.creme },
});
