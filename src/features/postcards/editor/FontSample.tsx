import { StyleSheet, Text as RNText, View } from 'react-native';

import type { PostcardFontId } from '@/domain/postcards';
import { useTheme } from '@/ui';

import { postcardFontStyle } from '../render/fonts';

export interface FontSampleProps {
  font: PostcardFontId;
  /** Faux tant que les polices des cartes ne sont pas chargées. */
  fontsReady: boolean;
}

/** « Aa » dessiné dans une police de carte, pour la choisir d'un coup d'œil. */
export function FontSample({ font, fontsReady }: FontSampleProps) {
  const { colors, radius } = useTheme();
  return (
    <View style={[styles.sample, { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm }]}>
      <RNText allowFontScaling={false} style={[postcardFontStyle(font, 24, fontsReady), { color: colors.text }]}>
        Aa
      </RNText>
    </View>
  );
}

const styles = StyleSheet.create({
  sample: { width: 64, height: 46, alignItems: 'center', justifyContent: 'center' },
});
