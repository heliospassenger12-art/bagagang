import { Image, StyleSheet, View } from 'react-native';

import type { PictureStickerId } from '@/domain/postcardPictures';

import { BrandTitle } from './BrandText';
import { memoryColors } from './familyColors';
import { PressableScale } from './PressableScale';
import { Rays } from './Rays';
import { STICKER_PICTURES } from './stickers';
import { Text } from './Text';
import { elevation } from './theme';
import { useTheme } from './ThemeProvider';

export interface SurpriseTileProps {
  title: string;
  hint: string;
  sticker: PictureStickerId;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}

const { fill, ink } = memoryColors.all;

/** « Surprends-moi » : la grande bande violette au-dessus des tuiles, pour qui ne sait pas choisir. */
export function SurpriseTile({ title, hint, sticker, onPress, disabled, testID }: SurpriseTileProps) {
  const theme = useTheme();
  const { radius, spacing } = theme;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic="medium"
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      style={[styles.tile, elevation(theme, 'sm'), { borderRadius: radius.xl, paddingLeft: spacing.lg, backgroundColor: fill }]}
      testID={testID}>
      <View style={styles.rays} pointerEvents="none">
        <Rays size={280} color={ink} strength={0.45} />
      </View>
      <View style={styles.texts}>
        <BrandTitle size={24} color={ink}>
          {title}
        </BrandTitle>
        <Text variant="subhead" style={{ color: ink }}>
          {hint}
        </Text>
      </View>
      <Image source={STICKER_PICTURES[sticker]} resizeMode="contain" accessible={false} accessibilityIgnoresInvertColors style={styles.art} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { width: '100%', height: 124, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  rays: { position: 'absolute', right: -70, top: -78 },
  texts: { flex: 1 },
  art: { width: 130, height: 112, marginRight: 10, transform: [{ rotate: '6deg' }] },
});
