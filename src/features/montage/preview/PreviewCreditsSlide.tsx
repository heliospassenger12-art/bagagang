import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import { formatDateRange } from '@/domain/dates';
import { FILM_BLACK } from '@/domain/montageLook';
import { t } from '@/i18n';
import { darkColors, Text } from '@/ui';

export interface PreviewCreditsSlideProps {
  title: string;
  names: readonly string[];
  startDate: string;
  endDate: string;
  /** Mot de la fin choisi par l'auteur ('' = aucun). */
  text: string;
  width: number;
}

/** Générique de fin : titre, voyageurs, dates du voyage, mot de la fin. Fond noir, comme au cinéma. */
export function PreviewCreditsSlide({ title, names, startDate, endDate, text, width }: PreviewCreditsSlideProps) {
  const size = Math.max(18, Math.min(30, Math.round(width * 0.075)));
  const dates = startDate && endDate ? formatDateRange(startDate, endDate) : '';
  return (
    <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: FILM_BLACK }]} testID="montage-preview-credits">
      <Animated.View entering={FadeInUp.duration(900).delay(200)} style={styles.block}>
        <Text
          weight="bold"
          align="center"
          numberOfLines={3}
          maxFontSizeMultiplier={1.2}
          style={{ color: darkColors.text, fontSize: size, lineHeight: Math.round(size * 1.2) }}>
          {title}
        </Text>
        <View style={[styles.rule, { backgroundColor: darkColors.accent }]} />
        {names.length > 0 ? (
          <View style={styles.names}>
            <Text variant="caption" align="center" maxFontSizeMultiplier={1.2} style={[styles.upper, { color: darkColors.textSecondary }]}>
              {t('montage.preview.creditsWith')}
            </Text>
            <Text variant="headline" align="center" numberOfLines={4} maxFontSizeMultiplier={1.2} style={{ color: darkColors.text }}>
              {names.join(' · ')}
            </Text>
          </View>
        ) : null}
        {dates ? (
          <Text variant="subhead" align="center" maxFontSizeMultiplier={1.2} style={{ color: darkColors.textSecondary }}>
            {dates}
          </Text>
        ) : null}
        {text ? (
          <Text variant="callout" align="center" numberOfLines={4} maxFontSizeMultiplier={1.2} style={[styles.italic, { color: darkColors.text }]}>
            {text}
          </Text>
        ) : null}
      </Animated.View>
      <Animated.View entering={FadeIn.duration(800).delay(1400)} style={styles.footer}>
        <Text variant="caption" align="center" maxFontSizeMultiplier={1.2} style={{ color: darkColors.textTertiary }}>
          {t('montage.preview.creditsMadeWith')}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  block: { alignItems: 'center', gap: 14 },
  names: { alignItems: 'center', gap: 4 },
  rule: { width: 44, height: 3, borderRadius: 1.5 },
  upper: { textTransform: 'uppercase', letterSpacing: 2 },
  italic: { fontStyle: 'italic' },
  footer: { position: 'absolute', bottom: 22, left: 0, right: 0 },
});
