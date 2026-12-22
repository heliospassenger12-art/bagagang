import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { globeColors, useTheme } from '@/ui';

/** Positions (en part de l'écran) et tailles des étoiles : toujours les mêmes, pas de hasard. */
const STARS: readonly (readonly [number, number, number])[] = [
  [0.08, 0.1, 2.4],
  [0.2, 0.04, 1.6],
  [0.9, 0.08, 2.2],
  [0.78, 0.17, 1.4],
  [0.05, 0.42, 1.6],
  [0.95, 0.38, 1.8],
  [0.12, 0.74, 2],
  [0.88, 0.7, 1.5],
  [0.5, 0.03, 1.4],
  [0.66, 0.93, 1.8],
  [0.3, 0.9, 1.4],
];

/** Un petit nuage rond, façon dessin (largeur ≈ 64). */
const CLOUD = 'M14 30a11 11 0 0 1 3-21 15 15 0 0 1 28-2 11 11 0 0 1 9 20 8 8 0 0 1-4 3z';

/** Décor derrière le globe : quelques étoiles et deux nuages. Ne bouge pas, ne capte aucun geste. */
export const GlobeSky = memo(function GlobeSky({ width, height }: { width: number; height: number }) {
  const { colors } = useTheme();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        {STARS.map(([x, y, r], index) => (
          <Circle key={index} cx={x * width} cy={y * height} r={r} fill={globeColors.star} opacity={0.85} />
        ))}
        <G transform={`translate(${width * 0.06} ${height * 0.16}) scale(0.9)`} opacity={0.9}>
          <Path d={CLOUD} fill={globeColors.cloud} stroke={colors.border} strokeWidth={1.5} />
        </G>
        <G transform={`translate(${width * 0.74} ${height * 0.58}) scale(1.15)`} opacity={0.9}>
          <Path d={CLOUD} fill={globeColors.cloud} stroke={colors.border} strokeWidth={1.5} />
        </G>
      </Svg>
    </View>
  );
});
