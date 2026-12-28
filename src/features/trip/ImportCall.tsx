import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

const { soleil, nuit, sable } = brand.colors;
const clear = (alpha: string) => `${brand.packs.gloss}${alpha}`;
/** Les éclats qui scintillent : place (en part du bouton), taille, moment. */
const GLINTS = [
  { left: '16%', top: 3, size: 18, at: 0 },
  { left: '68%', top: 5, size: 16, at: 1.3 },
  { left: '86%', top: 4, size: 22, at: 2.1 },
  { left: '80%', top: 44, size: 17, at: 0.7 },
] as const;

/**
 * « Déjà réservé ? Importer » : le seul bouton jaune de l'écran (demande du propriétaire, 28/12, quand la pochette
 * « J'importe mon voyage » est partie). Il respire à peine, un reflet passe, quelques éclats scintillent. Une seule
 * horloge, transform et opacité seulement ; immobile avec « Réduire les animations » et quand l'écran n'est plus devant.
 */
export function ImportCall({ label, onPress }: { label: string; onPress: () => void }) {
  const { radius, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const time = useSharedValue(0);
  useEffect(() => {
    if (reduced || !focused) return;
    const start = time.get();
    time.set(withTiming(start + 3600, { duration: 3_600_000, easing: Easing.linear }));
    return () => cancelAnimation(time);
  }, [focused, reduced, time]);
  const breath = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.009 * (1 - Math.cos(time.get() * 2.4)) }] }));
  const shine = useAnimatedStyle(() => {
    const sweep = (time.get() % 3.6) / 1.2;
    return { transform: [{ translateX: (-0.5 + 1.6 * (sweep < 1 ? sweep : 0)) * width }, { rotate: '18deg' }] };
  });
  return (
    <Animated.View style={breath}>
      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={t('trip.import.openA11y')}
        style={[styles.row, { gap: spacing.md, borderRadius: radius.lg, padding: spacing.md }]}
        testID="import-open">
        <View style={[StyleSheet.absoluteFill, styles.light]} pointerEvents="none">
          <Animated.View style={[styles.shine, shine]}>
            <LinearGradient colors={[clear('00'), clear('99'), clear('33'), clear('B3'), clear('00')]} locations={[0, 0.35, 0.5, 0.62, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.flex} />
          </Animated.View>
          {reduced ? null : GLINTS.map((glint) => <Glint key={glint.left} {...glint} time={time} />)}
        </View>
        <View style={styles.bubble}>
          <Icon name="documents" size={22} color={nuit} />
        </View>
        <View style={styles.flex}>
          <Text variant="headline" weight="bold" style={styles.ink}>
            {label}
          </Text>
          <Text variant="footnote" style={styles.ink}>
            {t('trip.import.openHint')}
          </Text>
        </View>
        <Icon name="chevron-forward" size={20} color={nuit} />
      </PressableScale>
    </Animated.View>
  );
}

function Glint({ left, top, size, at, time }: (typeof GLINTS)[number] & { time: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const light = Math.max(0, Math.sin((time.get() + at) * 1.75)) ** 3;
    return { opacity: light, transform: [{ scale: 0.4 + 0.6 * light }, { rotate: `${light * 40}deg` }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left, top }, style]}>
      <Icon name="sparkles" size={size} color={brand.packs.gloss} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', overflow: 'hidden', backgroundColor: soleil },
  light: { overflow: 'hidden' },
  shine: { position: 'absolute', left: 0, top: -60, width: 90, height: 220 },
  bubble: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: sable },
  flex: { flex: 1 },
  ink: { color: nuit },
});
