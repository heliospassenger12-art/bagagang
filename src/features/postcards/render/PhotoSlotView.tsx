import { memo, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { LayoutSlot } from '@/domain/postcardLayouts';
import { CARD_MATERIALS, CARD_WHITE } from '@/domain/postcardPalette';
import { perforatedPath } from '@/domain/postcardShapes';
import type { CardSize, PostcardFrameId, PostcardPhotoSlot } from '@/domain/postcards';
import { Icon, a11yState } from '@/ui';

import { FilteredPhoto } from './FilteredPhoto';
import { PRESS_IN_AT_ONCE } from './webFixes';

export type PostcardRenderMode = 'final' | 'preview' | 'edit';

export interface PhotoSlotViewProps {
  index: number;
  geometry: LayoutSlot;
  content: PostcardPhotoSlot;
  frame: PostcardFrameId;
  frameColor: string;
  card: CardSize;
  mode: PostcardRenderMode;
  /** Dessin d'exemple d'un emplacement vide (choix d'un modèle), jamais sur l'image finale. */
  sample?: ImageSourcePropType;
  /** Filtre approché par un voile (vignettes, geste en cours). */
  fast: boolean;
  selected: boolean;
  /** Couleur du contour de sélection (thème de l'app). */
  selectionColor: string;
  accessibilityLabel?: string;
  onPress?: (index: number) => void;
  onPressIn?: (index: number) => void;
  testID?: string;
}

export interface FrameMetrics {
  /** Marges entre le bord de l'emplacement et la photo. */
  top: number;
  side: number;
  bottom: number;
  /** Rayon des coins de la photo. */
  radius: number;
  /** Fond visible dans les marges (`null` : rien). */
  mat: string | null;
  shadow: boolean;
}

/** Marges et décor d'un cadre, pour une carte de petit côté `unit`. */
export function frameMetrics(frame: PostcardFrameId, frameColor: string, unit: number, circle: boolean): FrameMetrics {
  const none: FrameMetrics = { top: 0, side: 0, bottom: 0, radius: 0, mat: null, shadow: false };
  // Un polaroïd ou un timbre ronds n'existent pas : sur une photo ronde, ce sont de simples bordures.
  const effective = circle && (frame === 'polaroid' || frame === 'stamp') ? 'white' : frame;
  switch (effective) {
    case 'white': {
      const border = unit * 0.024;
      return { ...none, top: border, side: border, bottom: border, mat: frameColor };
    }
    case 'polaroid':
      return { top: unit * 0.028, side: unit * 0.028, bottom: unit * 0.1, radius: 0, mat: frameColor, shadow: true };
    case 'rounded':
      return { ...none, radius: unit * 0.06 };
    case 'stamp': {
      const border = unit * 0.036;
      return { ...none, top: border, side: border, bottom: border };
    }
    case 'tape': {
      const border = unit * 0.012;
      return { top: border, side: border, bottom: border, radius: 0, mat: CARD_WHITE, shadow: true };
    }
    case 'double': {
      const border = unit * 0.026;
      return { ...none, top: border, side: border, bottom: border };
    }
    case 'shadow':
      return { ...none, shadow: true };
    default:
      return none;
  }
}

/**
 * Un emplacement photo du recto : la photo recadrée et filtrée, dans son cadre.
 * Sans photo, l'emplacement est une case de couleur (avec un repère dans l'éditeur et les aperçus).
 */
export const PhotoSlotView = memo(function PhotoSlotView({
  index,
  geometry,
  content,
  frame,
  frameColor,
  card,
  mode,
  sample,
  fast,
  selected,
  selectionColor,
  accessibilityLabel,
  onPress,
  onPressIn,
  testID,
}: PhotoSlotViewProps) {
  const unit = card.unit;
  const width = geometry.w * card.width;
  const height = geometry.h * card.height;
  const circle = geometry.shape === 'circle';
  const metrics = frameMetrics(frame, frameColor, unit, circle);
  const photoWidth = Math.max(1, width - metrics.side * 2);
  const photoHeight = Math.max(1, height - metrics.top - metrics.bottom);
  const outerRadius = circle ? Math.min(width, height) / 2 : metrics.radius;
  const photoRadius = circle ? Math.min(photoWidth, photoHeight) / 2 : metrics.radius;

  const outer: ViewStyle = {
    position: 'absolute',
    left: geometry.x * card.width,
    top: geometry.y * card.height,
    width,
    height,
    transform: geometry.rotation ? [{ rotate: `${geometry.rotation}deg` }] : undefined,
    borderRadius: outerRadius,
    backgroundColor: metrics.mat ?? undefined,
    boxShadow: metrics.shadow ? `0px ${unit * 0.012}px ${unit * 0.04}px ${CARD_MATERIALS.shadow}` : undefined,
  };

  const perforated = frame === 'stamp' && !circle;
  const doubled = frame === 'double';
  const line = Math.max(0.5, unit * 0.006);

  let decor: ReactNode = null;
  if (perforated) {
    decor = (
      <Svg width={width} height={height} style={[StyleSheet.absoluteFill, styles.inert]}>
        <Path d={perforatedPath(width, height, unit * 0.011)} fill={frameColor} />
      </Svg>
    );
  } else if (doubled) {
    // Double filet : deux traits fins séparés par le fond de la carte.
    decor = (
      <>
        <View style={[StyleSheet.absoluteFill, styles.inert, { borderWidth: line, borderColor: frameColor, borderRadius: outerRadius }]} />
        <View
          style={[
            styles.inert,
            {
              position: 'absolute',
              left: unit * 0.014,
              top: unit * 0.014,
              right: unit * 0.014,
              bottom: unit * 0.014,
              borderWidth: line,
              borderColor: frameColor,
              borderRadius: circle ? outerRadius : 0,
            },
          ]}
        />
      </>
    );
  }

  const tape =
    frame === 'tape' ? (
      <>
        {[
          { left: -unit * 0.035, rotate: '-38deg' },
          { right: -unit * 0.035, rotate: '38deg' },
        ].map((piece, position) => (
          <View
            key={position}
            style={[
              styles.inert,
              {
                position: 'absolute',
                top: -unit * 0.012,
                left: piece.left,
                right: piece.right,
                width: unit * 0.13,
                height: unit * 0.042,
                backgroundColor: frameColor,
                opacity: 0.86,
                transform: [{ rotate: piece.rotate }],
              },
            ]}
          />
        ))}
      </>
    ) : null;

  const mark = Math.max(10, Math.min(photoWidth, photoHeight) * 0.3);
  const body = (
    <>
      {decor}
      <View
        style={{
          position: 'absolute',
          left: metrics.side,
          top: metrics.top,
          width: photoWidth,
          height: photoHeight,
          borderRadius: photoRadius,
          overflow: 'hidden',
          backgroundColor: CARD_MATERIALS.emptySlots[index % CARD_MATERIALS.emptySlots.length],
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {content.photo ? (
          <FilteredPhoto photo={content.photo} width={photoWidth} height={photoHeight} crop={content} filter={content.filter} fast={fast} />
        ) : sample && mode === 'preview' ? (
          <Image source={sample} resizeMode="cover" accessible={false} accessibilityIgnoresInvertColors style={styles.sample} />
        ) : mode !== 'final' ? (
          <Icon name={mode === 'edit' ? 'add-circle-outline' : 'image-outline'} size={mark} color={CARD_MATERIALS.emptySlotMark} />
        ) : null}
      </View>
      {tape}
      {selected ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.inert,
            { borderWidth: 2.5, borderColor: selectionColor, borderRadius: outerRadius, borderStyle: 'dashed' },
          ]}
        />
      ) : null}
    </>
  );

  if (!onPress) {
    return <View style={[outer, styles.inert]}>{body}</View>;
  }
  return (
    <Pressable
      style={outer}
      onPress={() => onPress(index)}
      onPressIn={onPressIn ? () => onPressIn(index) : undefined}
      {...PRESS_IN_AT_ONCE}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...a11yState({ selected })}
      testID={testID}>
      {body}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  inert: { pointerEvents: 'none' },
  sample: { width: '100%', height: '100%' },
});
