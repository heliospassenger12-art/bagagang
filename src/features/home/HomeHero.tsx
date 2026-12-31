import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { User } from '@/domain/types';
import { CurrentUserChip } from '@/features/trip/CurrentUserChip';
import { t } from '@/i18n';
import { BrandTitle, Icon, KineticTitle, OnBand, PressableScale, Rays, Text, useSafeInsets, useTheme, Wordmark } from '@/ui';
import { brand } from '@/ui/brand';

import { HomeFlight } from './HomeFlight';

export interface HomeHeroProps {
  /** Prénom affiché dans le bonjour. */
  name: string | null;
  /** Ceux qui sont dans l'avion à la place des voyageurs dessinés (`homeGang`). */
  gang: readonly User[];
  /** Des voyages juste en dessous : le bandeau leur laisse plus de place. */
  compact?: boolean;
  onNewTrip: () => void;
  /** Revenir au carrousel des pochettes. */
  onBack: () => void;
}

const BUTTON = 62;
/** De combien l'avion passe devant le bouton. */
const OVERLAP = 16;
/** « On part ? » en deux lignes : écart des lignes et largeur de « part ? », pour une lettre de 1 point. */
const LEADING = 1.04;
const WORD = 2.7;
/** Hauteur du bonjour, avec l'espace qui le suit. */
const HELLO = 24;
const RAYS = 460;

/**
 * Haut de l'accueil, comme une pochette ouverte : les nuages peints, l'avion et ses passagers, le bonjour, son avatar
 * (« Mon compte ») et un seul bouton, « Nouveau voyage ». La destination se demande sur l'écran suivant, une seule fois.
 */
export function HomeHero({ name, gang, compact = false, onNewTrip, onBack }: HomeHeroProps) {
  const { colors, spacing, shadow } = useTheme();
  const insets = useSafeInsets();
  const { width, fontScale } = useWindowDimensions();
  const title = (width < 360 ? 40 : 46) - (compact ? 4 : 0);
  const gap = compact ? 20 : 30;
  const under = compact ? 18 : 20;
  // La place de l'avion : à droite du titre, sous son avatar, un peu devant le bouton.
  const room = {
    width: Math.max(120, Math.min(250, width - 42 - title * WORD * Math.min(fontScale, 1.3))),
    height: gap * 2 + HELLO + title * (LEADING * 2 + 0.14) + OVERLAP - 2,
  };
  return (
    <View style={[styles.hero, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.xl, paddingBottom: under }]}>
      {/* Prolonge la couleur au-dessus quand on tire la liste vers le bas. */}
      <View style={styles.above} />
      <View style={[StyleSheet.absoluteFill, styles.scene]} pointerEvents="none">
        <View style={[styles.rays, { right: 110 - RAYS / 2, bottom: under + BUTTON + room.height * 0.45 - RAYS / 2 }]}>
          <Rays size={RAYS} color="#FFFFFF" strength={0.42} />
        </View>
        <Clouds width={width} low={compact ? 30 : 14} />
      </View>
      <View style={styles.row}>
        <View style={styles.brand}>
          <PressableScale onPress={onBack} haptic="light" accessibilityRole="button" accessibilityLabel={t('onboarding.backA11y')} style={styles.back} testID="home-back">
            <Icon name="chevron-back" size={26} color={brand.colors.sable} />
          </PressableScale>
          <Wordmark size={27} onDark />
        </View>
        <OnBand.Provider value>
          <CurrentUserChip ringColor={brand.colors.sable} />
        </OnBand.Provider>
      </View>
      <View style={{ marginVertical: gap, gap: 2 }}>
        <Text variant="headline" numberOfLines={1} style={{ color: brand.colors.sable, maxWidth: width - spacing.xl - room.width * 0.82 }}>
          {name ? t('home.hello', { name }) : t('home.helloAnyone')}
        </Text>
        <KineticTitle size={title} leading={LEADING} color={brand.colors.sable} delay={150}>
          {t('home.go')}
        </KineticTitle>
      </View>
      <PressableScale
        onPress={onNewTrip}
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={t('home.newTrip')}
        testID="new-trip"
        style={[styles.start, shadow.lg, { backgroundColor: colors.accent, gap: spacing.sm }]}>
        <BrandTitle size={26} color={colors.onAccent}>
          +
        </BrandTitle>
        <BrandTitle size={21} color={colors.onAccent} numberOfLines={1}>
          {t('home.newTrip')}
        </BrandTitle>
      </PressableScale>
      <HomeFlight gang={gang} room={room} bottom={under + BUTTON - OVERLAP} />
    </View>
  );
}

/** Largeur, en points, à partir de laquelle la mer de nuages se répète, une fois sur deux en miroir. */
const CLOUD = 560;

/** La mer de nuages des pochettes (`docs/pochettes/nuages.py`) ; `low` : de combien elle descend sous le bord. */
function Clouds({ width, low }: { width: number; low: number }) {
  const count = Math.ceil(width / CLOUD);
  // Des points entiers, bord à bord : ni fente ni recouvrement (la transparence y compterait double).
  const side = Math.ceil(width / count);
  const size = { width: side, height: (side * 325) / 800 };
  return (
    <View style={[styles.clouds, { bottom: -low }]}>
      {Array.from({ length: count }, (_, index) => (
        <Image key={index} source={require('@/assets/images/start/nuages.webp')} resizeMode="stretch" accessibilityIgnoresInvertColors style={[size, { transform: [{ scaleX: index % 2 ? -1 : 1 }] }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: brand.colors.lagon, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: brand.colors.lagon },
  scene: { borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  rays: { position: 'absolute' },
  clouds: { position: 'absolute', left: 0, flexDirection: 'row' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center' },
  // Le dessin s'aligne sur la marge, la zone à toucher garde ses 44 points.
  back: { width: 44, height: 44, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: BUTTON, borderRadius: BUTTON / 2, paddingHorizontal: 20 },
});
