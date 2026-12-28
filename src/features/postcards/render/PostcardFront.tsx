import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { layoutGeometry } from '@/domain/postcardLayouts';
import { CARD_MATERIALS, CARD_WHITE } from '@/domain/postcardPalette';
import { filmHolesPath } from '@/domain/postcardShapes';
import { cardSize, type PostcardDesign, type PostcardLayer } from '@/domain/postcards';
import { t } from '@/i18n';
import { a11yState, useTheme } from '@/ui';

import { CardBackground } from './CardBackground';
import { CARD_CLIP, PRESS_IN_AT_ONCE } from './webFixes';
import { usePostcardFonts } from './fonts';
import { PhotoSlotView, type PostcardRenderMode } from './PhotoSlotView';
import { StickerLayerView, stickerSize } from './StickerLayerView';
import { TextLayerView } from './TextLayerView';

export interface PostcardFrontProps {
  design: PostcardDesign;
  /** Largeur de la carte en points ; tout le reste en découle. */
  width: number;
  /**
   * `final` : image à imprimer ou à envoyer (aucun repère) ; `preview` (défaut) : aperçu, les
   * emplacements vides montrent un pictogramme ; `edit` : éditeur (repères et sélection).
   */
  mode?: PostcardRenderMode;
  /** Coins arrondis de la carte (défaut : oui, sauf en mode `final`). */
  rounded?: boolean;
  /** Dessins d'exemple pour les emplacements encore vides (choix d'un modèle). */
  samples?: readonly ImageSourcePropType[];
  /** Filtres approchés par un voile de couleur : plus léger, pour les petites vignettes. */
  fast?: boolean;
  /** Emplacement en cours de recadrage au doigt : son filtre est approché le temps du geste. */
  fastSlot?: number | null;
  selectedLayerId?: string | null;
  selectedSlot?: number | null;
  onLayerPress?: (id: string) => void;
  onLayerPressIn?: (id: string) => void;
  onSlotPress?: (index: number) => void;
  onSlotPressIn?: (index: number) => void;
  onBackgroundPress?: () => void;
  onBackgroundPressIn?: () => void;
  testID?: string;
}

const ALIGN_SELF = { left: 'flex-start', center: 'center', right: 'flex-end' } as const;

function layerLabel(layer: PostcardLayer): string {
  if (layer.kind === 'text') return t('postcards.render.textLayer', { text: layer.text });
  if (layer.mode === 'emoji') return t('postcards.render.emojiLayer', { emoji: layer.emoji });
  return t('postcards.render.stickerLayer', { name: t(`postcards.stickers.${layer.art}`) });
}

/**
 * Recto d'une carte postale, dessiné UNIQUEMENT à partir de son `design` et d'une largeur.
 * Le même composant sert à la vignette d'une liste, à l'éditeur et à l'image finale : toutes les
 * tailles sont des fractions de la carte.
 */
export const PostcardFront = memo(function PostcardFront({
  design,
  width,
  mode = 'preview',
  rounded,
  samples,
  fast = false,
  fastSlot = null,
  selectedLayerId = null,
  selectedSlot = null,
  onLayerPress,
  onLayerPressIn,
  onSlotPress,
  onSlotPressIn,
  onBackgroundPress,
  onBackgroundPressIn,
  testID,
}: PostcardFrontProps) {
  const theme = useTheme();
  const fontsReady = usePostcardFonts();
  const card = cardSize(design.orientation, width);
  const { front } = design;
  const geometry = useMemo(() => layoutGeometry(front.layout, design.orientation), [front.layout, design.orientation]);
  const selection = theme.colors.primary;
  const isRounded = rounded ?? mode !== 'final';

  const band = geometry.band;
  const bandWidth = band ? band.w * card.width : 0;
  const bandHeight = band ? band.h * card.height : 0;
  const holes = card.unit * 0.085;

  return (
    <View
      testID={testID}
      style={[styles.card, { width: card.width, height: card.height, borderRadius: isRounded ? card.unit * 0.028 : 0 }]}>
      <CardBackground background={front.background} orientation={design.orientation} />
      {onBackgroundPress ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onBackgroundPress}
          onPressIn={onBackgroundPressIn}
          {...PRESS_IN_AT_ONCE}
          accessible={false}
          importantForAccessibility="no"
        />
      ) : null}

      {band ? (
        // Bande de pellicule noire, avec ses deux rangées de perforations.
        <View
          style={[
            styles.inert,
            { position: 'absolute', left: band.x * card.width, top: band.y * card.height, width: bandWidth, height: bandHeight, backgroundColor: CARD_MATERIALS.film },
          ]}>
          <Svg width={bandWidth} height={bandHeight}>
            {band.direction === 'horizontal' ? (
              <>
                <Path d={filmHolesPath(bandWidth, holes, true)} fill={CARD_MATERIALS.filmHole} />
                <Path d={filmHolesPath(bandWidth, holes, true)} fill={CARD_MATERIALS.filmHole} transform={`translate(0 ${bandHeight - holes})`} />
              </>
            ) : (
              <>
                <Path d={filmHolesPath(bandHeight, holes, false)} fill={CARD_MATERIALS.filmHole} />
                <Path d={filmHolesPath(bandHeight, holes, false)} fill={CARD_MATERIALS.filmHole} transform={`translate(${bandWidth - holes} 0)`} />
              </>
            )}
          </Svg>
        </View>
      ) : null}

      {geometry.slots.map((slot, index) => (
        <PhotoSlotView
          key={index}
          index={index}
          geometry={slot}
          content={front.photos[index]}
          frame={front.frame}
          frameColor={front.frameColor}
          card={card}
          mode={mode}
          sample={samples?.length ? samples[index % samples.length] : undefined}
          fast={fast || fastSlot === index}
          selected={mode === 'edit' && selectedSlot === index}
          selectionColor={selection}
          accessibilityLabel={
            front.photos[index]?.photo
              ? t('postcards.render.photoSlot', { index: index + 1 })
              : t('postcards.render.emptySlot', { index: index + 1 })
          }
          onPress={onSlotPress}
          onPressIn={onSlotPressIn}
          testID={testID ? `${testID}-slot-${index}` : undefined}
        />
      ))}

      {front.layers.map((layer) => {
        const selected = mode === 'edit' && selectedLayerId === layer.id;
        const rotate = layer.rotation ? [{ rotate: `${layer.rotation}deg` }] : undefined;
        let frame: ViewStyle;
        let hit: ViewStyle;
        let slop = 0;
        if (layer.kind === 'text') {
          const boxWidth = layer.width * card.width;
          // Zone haute et centrée sur le calque : le texte s'y centre tout seul, sans qu'on le mesure.
          const tall = card.height * 2;
          frame = {
            position: 'absolute',
            left: layer.x * card.width - boxWidth / 2,
            top: layer.y * card.height - tall / 2,
            width: boxWidth,
            height: tall,
            justifyContent: 'center',
            transform: rotate,
          };
          hit = { alignSelf: ALIGN_SELF[layer.align], maxWidth: '100%' };
        } else {
          const size = stickerSize(layer, card);
          frame = {
            position: 'absolute',
            left: layer.x * card.width - size.width / 2,
            top: layer.y * card.height - size.height / 2,
            width: size.width,
            height: size.height,
            transform: rotate,
          };
          hit = { width: size.width, height: size.height };
          // Un petit autocollant garde une zone de toucher confortable.
          slop = Math.max(0, (44 - Math.min(size.width, size.height)) / 2);
        }
        const content =
          layer.kind === 'text' ? (
            <TextLayerView layer={layer} card={card} fontsReady={fontsReady} />
          ) : (
            <StickerLayerView layer={layer} card={card} fontsReady={fontsReady} />
          );
        const outline = selected ? (
          <View style={[styles.outline, styles.inert, { borderColor: selection }]} />
        ) : null;
        return (
          <View key={layer.id} style={[frame, styles.passThrough]}>
            {onLayerPress ? (
              <Pressable
                style={hit}
                hitSlop={slop}
                onPress={() => onLayerPress(layer.id)}
                onPressIn={onLayerPressIn ? () => onLayerPressIn(layer.id) : undefined}
                {...PRESS_IN_AT_ONCE}
                accessibilityRole="button"
                accessibilityLabel={layerLabel(layer)}
                {...a11yState({ selected })}
                testID={testID ? `${testID}-layer-${layer.id}` : undefined}>
                {outline}
                {content}
              </Pressable>
            ) : (
              <View style={[hit, styles.inert]}>{content}</View>
            )}
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  card: { ...CARD_CLIP, backgroundColor: CARD_WHITE },
  inert: { pointerEvents: 'none' },
  // Le cadre d'un calque ne capte pas les touchers : seul son contenu réagit.
  passThrough: { pointerEvents: 'box-none' },
  // Contour de sélection : pointillés à la couleur du thème, doublés d'un liseré blanc pour rester
  // visibles sur une photo claire comme sur une photo sombre.
  outline: {
    position: 'absolute',
    left: -5,
    top: -5,
    right: -5,
    bottom: -5,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 6,
    boxShadow: `0px 0px 0px 1px ${CARD_WHITE}`,
  },
});
