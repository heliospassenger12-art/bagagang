import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { darkColors, lightColors, Text } from '@/ui';

export interface PreviewTitleSlideProps {
  /** Texte du carton de titre. */
  text: string;
  /** Ligne plus petite sous le texte (le titre du montage, s'il est différent). */
  subtitle?: string;
  /** Largeur du cadre : la taille du texte s'y adapte. */
  width: number;
}

/**
 * Carton de titre de l'aperçu. Comme un générique de film, il a le même habillage en thème clair
 * et en thème sombre : un dégradé aux couleurs d'Escale, le texte en blanc.
 */
export function PreviewTitleSlide({ text, subtitle, width }: PreviewTitleSlideProps) {
  const size = Math.max(20, Math.min(34, Math.round(width * 0.085)));
  return (
    <View style={StyleSheet.absoluteFill} testID="montage-preview-title-card">
      <LinearGradient
        colors={[lightColors.primary, darkColors.primarySoft, darkColors.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.center}>
        <Animated.View entering={FadeInDown.duration(700).delay(200)} style={styles.texts}>
          <Text
            weight="bold"
            align="center"
            numberOfLines={4}
            maxFontSizeMultiplier={1.2}
            style={{ color: darkColors.text, fontSize: size, lineHeight: Math.round(size * 1.2) }}>
            {text}
          </Text>
          <View style={[styles.rule, { backgroundColor: darkColors.accent }]} />
          {subtitle ? (
            <Text
              variant="subhead"
              align="center"
              numberOfLines={2}
              maxFontSizeMultiplier={1.2}
              style={{ color: darkColors.textSecondary }}>
              {subtitle}
            </Text>
          ) : null}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  texts: { alignItems: 'center', gap: 14 },
  rule: { width: 44, height: 3, borderRadius: 1.5 },
});
