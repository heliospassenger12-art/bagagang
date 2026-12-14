import { LinearGradient } from 'expo-linear-gradient';
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PAPER_STYLES, shadeOf, tintOf } from '@/domain/postcardPalette';
import { fiberPath, patternLayers } from '@/domain/postcardShapes';
import type { PostcardBackground, PostcardOrientation } from '@/domain/postcards';

export interface CardBackgroundProps {
  background: PostcardBackground;
  orientation: PostcardOrientation;
}

/** Zone de dessin des motifs : 2 unités par millimètre, donc 296 × 210 en paysage. */
export function patternBox(orientation: PostcardOrientation): { vw: number; vh: number } {
  return orientation === 'landscape' ? { vw: 296, vh: 210 } : { vw: 210, vh: 296 };
}

/** Points de départ et d'arrivée d'un dégradé pour un angle en degrés (180 = de haut en bas). */
export function gradientPoints(angle: number): { start: { x: number; y: number }; end: { x: number; y: number } } {
  const radians = (angle * Math.PI) / 180;
  const dx = Math.sin(radians) / 2;
  const dy = -Math.cos(radians) / 2;
  return { start: { x: 0.5 - dx, y: 0.5 - dy }, end: { x: 0.5 + dx, y: 0.5 + dy } };
}

/**
 * Fond du recto : couleur unie, dégradé, papier (avec ses petites fibres) ou motif.
 * Remplit tout son parent ; les motifs sont dessinés dans une zone fixe puis mis à l'échelle,
 * ils ont donc le même aspect en vignette, dans l'éditeur et à l'impression.
 */
export const CardBackground = memo(function CardBackground({ background, orientation }: CardBackgroundProps) {
  const { vw, vh } = patternBox(orientation);
  const paper = background.kind === 'paper' ? background.paper : null;
  const pattern = background.kind === 'pattern' ? background.pattern : null;
  const fibers = useMemo(() => (paper ? fiberPath(vw, vh) : ''), [paper, vw, vh]);
  const layers = useMemo(() => (pattern ? patternLayers(pattern, vw, vh) : []), [pattern, vw, vh]);

  if (background.kind === 'gradient') {
    const { start, end } = gradientPoints(background.angle);
    return <LinearGradient colors={[background.from, background.to]} start={start} end={end} style={StyleSheet.absoluteFill} />;
  }

  if (background.kind === 'paper') {
    const style = PAPER_STYLES[background.paper] ?? PAPER_STYLES.cream;
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: style.base }]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${vw} ${vh}`} preserveAspectRatio="none">
          <Path d={fibers} stroke={style.fiber} strokeWidth={0.5} strokeLinecap="round" fill="none" opacity={0.75} />
        </Svg>
      </View>
    );
  }

  if (background.kind === 'pattern') {
    const shades = { main: background.color, light: tintOf(background.color, 0.5), dark: shadeOf(background.color, 0.3) };
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: background.ground }]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${vw} ${vh}`} preserveAspectRatio="none">
          {layers.map((layer, index) =>
            layer.mode === 'fill' ? (
              <Path key={index} d={layer.d} fill={shades[layer.shade]} opacity={layer.opacity ?? 1} />
            ) : (
              <Path
                key={index}
                d={layer.d}
                stroke={shades[layer.shade]}
                strokeWidth={layer.width ?? 1}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity={layer.opacity ?? 1}
              />
            ),
          )}
        </Svg>
      </View>
    );
  }

  return <View style={[StyleSheet.absoluteFill, { backgroundColor: background.color }]} />;
});
