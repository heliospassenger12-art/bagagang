import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';

import type { ExploreKey } from '@/domain/families';
import { tn } from '@/i18n';
import { Badge, BrandTitle, elevation, PressableScale, useTheme } from '@/ui';

import { familyArt, familyLabel } from './explore';

/** Une grande image à toucher : « Bien manger ». `count` : des rendez-vous tombent pendant le séjour. */
export function FamilyTile({ family, count = 0, onPress }: { family: ExploreKey; count?: number; onPress: () => void }) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const art = familyArt(family);
  const label = familyLabel(family);
  return (
    <PressableScale
      haptic="light"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}. ${tn('discover.panels.during', count)}` : label}
      style={[styles.tile, elevation(theme, 'sm'), { borderRadius: radius.xl, backgroundColor: colors.primarySoft }]}
      testID={`explore-${family}`}>
      <View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: radius.xl }]}>
        {art ? <Image source={art} style={styles.art} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
        <LinearGradient colors={['transparent', colors.overlay]} locations={[0.4, 1]} style={StyleSheet.absoluteFill} />
      </View>
      {count > 0 ? <Badge count={count} style={styles.badge} /> : null}
      <BrandTitle size={19} color={colors.onMedia} style={{ marginHorizontal: spacing.md, marginBottom: spacing.sm }}>
        {label}
      </BrandTitle>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { height: 126, flexBasis: '47%', flexGrow: 1, justifyContent: 'flex-end' },
  clip: { overflow: 'hidden' },
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 10, right: 10 },
});
