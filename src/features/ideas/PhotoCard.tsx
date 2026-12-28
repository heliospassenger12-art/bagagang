import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { Icon, PressableScale, RemoteImage, Text, useTheme, type IconName } from '@/ui';

export interface PhotoCardProps {
  title: string;
  subtitle?: string;
  source: ImageSourcePropType | null;
  /** Montrée tant qu'il n'y a pas d'image. */
  icon: IconName;
  onPress: () => void;
  width?: number;
  height?: number;
  testID?: string;
}

/** Une grande image, et son nom posé dessus : on choisit avec les yeux. */
export function PhotoCard({ title, subtitle, source, icon, onPress, width = 160, height = 200, testID }: PhotoCardProps) {
  const { colors, radius, spacing } = useTheme();
  const [failed, setFailed] = useState(false);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle].filter(Boolean).join('. ')}
      style={[styles.card, { width, height, borderRadius: radius.lg, backgroundColor: colors.primary }]}
      testID={testID}>
      {source && !failed ? (
        <RemoteImage source={source} style={styles.fill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      ) : (
        <View style={styles.icon}>
          <Icon name={icon} size={40} color={colors.onPrimary} />
        </View>
      )}
      <LinearGradient colors={['transparent', colors.overlay, colors.overlay]} locations={[0, 0.45, 1]} style={[styles.caption, { paddingHorizontal: spacing.md, paddingBottom: spacing.md }]}>
        <Text variant="callout" weight="bold" numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ color: colors.onMedia }}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" weight="semibold" numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ color: colors.onMedia }}>
            {subtitle}
          </Text>
        ) : null}
      </LinearGradient>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', justifyContent: 'flex-end' },
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  icon: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  caption: { paddingTop: 44 },
});
