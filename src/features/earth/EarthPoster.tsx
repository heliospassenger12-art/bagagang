import { useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import type { EarthPadding, EarthTheme } from '@/earth/protocol';
import { earthColors } from '@/ui/earthColors';

const GLOBE: Record<EarthTheme, ImageSourcePropType> = {
  day: require('@/assets/images/earth/globe-jour.webp'),
  night: require('@/assets/images/earth/globe-nuit.webp'),
};

interface EarthPosterProps {
  kind: 'globe' | 'plain';
  theme: EarthTheme;
  padding?: EarthPadding;
  /** Dernière image de la carte, quand on y revient. */
  still: string | null;
}

/** Ce qu'on voit pendant que la carte se prépare : la Terre immobile au même endroit, puis elle s'anime. */
export function EarthPoster({ kind, theme, padding, still }: EarthPosterProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const colors = earthColors[theme];
  const { top = 0, bottom = 0, left = 0, right = 0 } = padding ?? {};
  const room = { width: Math.max(0, size.width - left - right), height: Math.max(0, size.height - top - bottom) };
  const side = Math.min(room.width, room.height);
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: kind === 'globe' ? colors.space[1] : colors.ground }]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize((now) => (now.width === width && now.height === height ? now : { width, height }));
      }}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden>
      {still ? (
        <Image source={{ uri: still }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : kind === 'plain' ? (
        <ActivityIndicator color={colors.water} />
      ) : side > 0 ? (
        <Image
          source={GLOBE[theme]}
          style={{ position: 'absolute', width: side, height: side, left: left + (room.width - side) / 2, top: top + (room.height - side) / 2 }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
