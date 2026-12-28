import { Image, StyleSheet, View } from 'react-native';

import type { ExploreKey } from '@/domain/families';
import { tn } from '@/i18n';
import { Badge, BrandTitle, elevation, PressableScale, useTheme } from '@/ui';
import { familyColors } from '@/ui/familyColors';

import { familyArt, familyLabel } from './explore';

/** Une grande image à toucher, sur la couleur de sa famille : « Bien manger ». `count` : des rendez-vous tombent pendant le séjour. */
export function FamilyTile({ family, count = 0, onPress }: { family: ExploreKey; count?: number; onPress: () => void }) {
  const theme = useTheme();
  const { radius, spacing } = theme;
  const { fill, ink } = familyColors[family];
  const art = familyArt(family);
  const label = familyLabel(family);
  return (
    <PressableScale
      haptic="light"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}. ${tn('discover.panels.during', count)}` : label}
      style={[styles.tile, elevation(theme, 'sm'), { borderRadius: radius.xl, backgroundColor: fill }]}
      testID={`explore-${family}`}>
      <View style={[styles.clip, { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }]}>
        {art ? <Image source={art} style={styles.art} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      </View>
      {count > 0 ? <Badge count={count} style={styles.badge} /> : null}
      <View style={[styles.name, { paddingHorizontal: spacing.md }]}>
        <BrandTitle size={19} color={ink}>
          {label}
        </BrandTitle>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { height: 146, flexBasis: '47%', flexGrow: 1 },
  clip: { flex: 1, overflow: 'hidden' },
  name: { minHeight: 42, justifyContent: 'center' },
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 10, right: 10 },
});
