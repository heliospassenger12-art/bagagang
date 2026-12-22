import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { t } from '@/i18n';
import { globeColors, Icon, PressableScale, Text, useTheme } from '@/ui';

/** Entrée « Le globe » de l'accueil : un petit globe dessiné et deux mots. */
export function GlobeEntryCard() {
  const { colors, spacing, radius } = useTheme();
  return (
    <PressableScale
      onPress={() => router.push('/globe')}
      accessibilityRole="button"
      accessibilityLabel={t('globe.entryA11y')}
      style={[styles.card, { borderRadius: radius.lg, backgroundColor: colors.surface, borderColor: colors.border, padding: spacing.md, gap: spacing.md }]}
      testID="open-globe">
      <Svg width={56} height={56} viewBox="0 0 56 56">
        <Circle cx={28} cy={28} r={24} fill={globeColors.ocean} stroke={globeColors.outline} strokeWidth={3} />
        <Path d="M17 14c5-3 9-1 9 3s-4 4-3 8 6 3 6 8-5 8-9 6-6-9-6-14 1-9 3-11z" fill={globeColors.land[0]} />
        <Path d="M35 12c4 1 8 5 9 9s-2 5-5 4-3-4-5-6-2-6 1-7z" fill={globeColors.land[1]} />
        <Path d="M36 31c3-1 7 1 7 4s-3 7-6 7-4-4-4-6 1-4 3-5z" fill={globeColors.land[3]} />
        <Ellipse cx={20} cy={17} rx={8} ry={4} fill={globeColors.shine} opacity={0.3} transform="rotate(-32 20 17)" />
        <Circle cx={30} cy={24} r={4} fill={globeColors.pins.city} stroke={globeColors.pinBorder} strokeWidth={1.5} />
      </Svg>
      <View style={styles.flex}>
        <Text variant="title2">{t('globe.title')}</Text>
        <Text variant="subhead" tone="secondary">
          {t('globe.entryHint')}
        </Text>
      </View>
      <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
  flex: { flex: 1 },
});
