import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { PICTURE_STICKERS, type PictureStickerId } from '@/domain/postcardPictures';
import { t } from '@/i18n';

import { OnBand } from './bandContext';
import { useBarColor } from './barColor';
import { BrandTitle } from './BrandText';
import { Rays } from './Rays';
import { RoundIcon } from './RoundIcon';
import { STICKER_PICTURES } from './stickers';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { useSafeInsets } from './useSafeInsets';

export interface StickerTopProps {
  title: string;
  subtitle?: string;
  /** La couleur de la page, et celle de ce qui est écrit dessus. */
  colors: { fill: string; ink: string };
  /** L'autocollant collé à droite du titre ; sans lui, le titre tient sur la ligne des boutons. */
  sticker?: PictureStickerId;
  /** Tout sur une ligne, avec un petit autocollant : pour un en-tête qui reste en haut de l'écran. */
  compact?: boolean;
  /** La place de l'heure et de la batterie, quand l'écran l'a déjà réservée. */
  insetTop?: number;
  /** `false` : pas de retour (un onglet). */
  back?: (() => void) | false;
  right?: ReactNode;
  children?: ReactNode;
}

function goBack() {
  // Une page ouverte directement n'a pas d'historique : on revient à l'accueil.
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

const ART = 122;
const SMALL_ART = 58;

/** Le haut de toutes les pages, comme dans Explorer : une couleur franche, un titre rond et un autocollant. */
export function StickerTop({ title, subtitle, colors, sticker, compact = false, insetTop, back = goBack, right, children }: StickerTopProps) {
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  const focused = useIsFocused();
  useBarColor(focused ? colors.fill : null);
  const aspect = sticker ? PICTURE_STICKERS[sticker] : 1;
  const art = compact ? SMALL_ART : ART;
  const width = aspect > 1 ? art : art * aspect;
  const big = !!sticker && !compact;
  const picture = sticker ? (
    <Image source={STICKER_PICTURES[sticker]} resizeMode="contain" accessible={false} accessibilityIgnoresInvertColors style={[compact ? styles.smallArt : styles.art, { width, height: width / aspect }]} />
  ) : null;
  const texts = (
    <View style={styles.flex}>
      <BrandTitle size={big ? 30 : compact && title.length > 20 ? 20 : 23} color={colors.ink} numberOfLines={big ? 3 : compact ? 2 : 1}>
        {title}
      </BrandTitle>
      {subtitle ? (
        <Text variant={compact ? 'footnote' : 'subhead'} weight="semibold" numberOfLines={compact ? 1 : 2} style={{ color: colors.ink }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
  return (
    <View style={[styles.top, { backgroundColor: colors.fill, gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: (insetTop ?? insets.top) + spacing.sm, paddingBottom: compact ? spacing.md : spacing.lg }]}>
      {focused ? <StatusBar style="light" /> : null}
      {sticker ? (
        <View style={compact ? styles.smallRays : styles.rays} pointerEvents="none">
          <Rays size={360} color="#FFFFFF" strength={0.42} />
        </View>
      ) : null}
      <View style={[styles.bar, { gap: spacing.sm }]}>
        {back ? <RoundIcon icon="chevron-back" onPress={back} accessibilityLabel={t('common.back')} testID="sticker-top-back" /> : null}
        {big ? <View style={styles.flex} /> : texts}
        {compact ? picture : null}
        {right ? (
          <OnBand.Provider value>
            <View style={[styles.right, { gap: spacing.sm }]}>{right}</View>
          </OnBand.Provider>
        ) : null}
      </View>
      {big ? (
        <View style={[styles.bar, { gap: spacing.sm }]}>
          {texts}
          {picture}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  rays: { position: 'absolute', right: -100, top: -30 },
  smallRays: { position: 'absolute', right: -90, top: -120 },
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  right: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  smallArt: { transform: [{ rotate: '4deg' }], marginVertical: -4 },
  art: { transform: [{ rotate: '4deg' }], marginTop: -8 },
});
