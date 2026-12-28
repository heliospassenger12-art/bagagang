import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { PICTURE_STICKERS, type PictureStickerId } from '@/domain/postcardPictures';
import { t } from '@/i18n';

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
  back?: () => void;
  right?: ReactNode;
  children?: ReactNode;
}

function goBack() {
  // Une page ouverte directement n'a pas d'historique : on revient à l'accueil.
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

const ART = 122;

/** Le haut des pages de souvenirs, comme dans Explorer : une couleur franche, un grand titre et un autocollant. */
export function StickerTop({ title, subtitle, colors, sticker, back = goBack, right, children }: StickerTopProps) {
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  const focused = useIsFocused();
  useBarColor(focused ? colors.fill : null);
  const aspect = sticker ? PICTURE_STICKERS[sticker] : 1;
  const width = aspect > 1 ? ART : ART * aspect;
  const texts = (
    <View style={styles.flex}>
      <BrandTitle size={sticker ? 30 : 23} color={colors.ink} numberOfLines={sticker ? 3 : 1}>
        {title}
      </BrandTitle>
      {subtitle ? (
        <Text variant="subhead" weight="semibold" numberOfLines={2} style={{ color: colors.ink }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
  return (
    <View style={[styles.top, { backgroundColor: colors.fill, gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: insets.top + spacing.sm, paddingBottom: spacing.lg }]}>
      {focused ? <StatusBar style="light" /> : null}
      {sticker ? (
        <View style={styles.rays} pointerEvents="none">
          <Rays size={360} color="#FFFFFF" strength={0.42} />
        </View>
      ) : null}
      <View style={[styles.bar, { gap: spacing.sm }]}>
        <RoundIcon icon="chevron-back" onPress={back} accessibilityLabel={t('common.back')} testID="sticker-top-back" />
        {sticker ? <View style={styles.flex} /> : texts}
        {right ? <View style={[styles.right, { gap: spacing.sm }]}>{right}</View> : null}
      </View>
      {sticker ? (
        <View style={[styles.bar, { gap: spacing.sm }]}>
          {texts}
          <Image source={STICKER_PICTURES[sticker]} resizeMode="contain" accessible={false} accessibilityIgnoresInvertColors style={[styles.art, { width, height: width / aspect }]} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  rays: { position: 'absolute', right: -100, top: -30 },
  bar: { flexDirection: 'row', alignItems: 'center' },
  right: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  art: { transform: [{ rotate: '4deg' }], marginTop: -8 },
});
