import { useImperativeHandle, useRef, type ComponentRef, type Ref } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';

import { combinedLayout } from '@/domain/postcardDelivery';
import { CARD_WHITE } from '@/domain/postcardPalette';
import { printSize, type PostcardDesign, type PostcardSide } from '@/domain/postcards';
import { canCaptureViews, captureView, type CaptureViewOptions } from '@/services/capture';

import { usePostcardFonts } from './fonts';
import { PostcardBack } from './PostcardBack';
import { PostcardFront } from './PostcardFront';

/** `both` : le recto et le verso réunis sur UNE image (pour les messageries). */
export type PostcardCaptureSide = PostcardSide | 'both';

export interface PostcardCaptureHandle {
  /**
   * Fabrique l'image HD d'une face (1748 × 1240 pixels en paysage, l'inverse en portrait), ou
   * l'image unique « recto + verso » (`both`, voir `combinedLayout`), et renvoie l'adresse d'un
   * fichier TEMPORAIRE. Sur iPhone c'est un chemin nu (« /private/var/… ») : les services
   * `postcardDelivery` savent le lire. Renvoie `null` si la capture est impossible (navigateur) ou a
   * échoué. Ne lève jamais d'erreur.
   */
  capture: (side: PostcardCaptureSide, options?: Pick<CaptureViewOptions, 'format' | 'quality'>) => Promise<string | null>;
  /** Faux tant que les polices des cartes ne sont pas chargées (attendre avant de capturer). */
  ready: boolean;
}

export interface PostcardCaptureStageProps {
  design: PostcardDesign;
  ref?: Ref<PostcardCaptureHandle>;
  /** Faces à préparer (défaut : les deux). Ne préparer que le recto allège l'écran. */
  sides?: readonly PostcardSide[];
}

/** Largeur d'affichage (en points) qui donne, une fois capturée, la largeur d'impression en pixels. */
export function captureStageWidth(design: Pick<PostcardDesign, 'orientation'>): number {
  return printSize(design.orientation).width / Math.max(1, PixelRatio.get());
}

/**
 * Scène invisible où la carte est dessinée en grand, prête à être « photographiée » en haute
 * définition. C'est exactement le même rendu que la vignette et l'éditeur (mode `final` : sans
 * repères ni coins arrondis), simplement plus large.
 *
 * Les deux faces sont posées sur un fond blanc, avec une marge : capturer ce fond donne l'image
 * unique « recto + verso » ; capturer une face seule donne son image d'impression.
 *
 * Usage : poser `<PostcardCaptureStage ref={stage} design={design} />` n'importe où dans l'écran,
 * puis `const uri = await stage.current?.capture('front')`.
 */
export function PostcardCaptureStage({ design, ref, sides = ['front', 'back'] }: PostcardCaptureStageProps) {
  const frontRef = useRef<ComponentRef<typeof View>>(null);
  const backRef = useRef<ComponentRef<typeof View>>(null);
  const bothRef = useRef<ComponentRef<typeof View>>(null);
  const ready = usePostcardFonts();
  const scale = Math.max(1, PixelRatio.get());
  const width = captureStageWidth(design);
  const pixels = printSize(design.orientation);
  const combined = combinedLayout(design.orientation);
  const face = { width: pixels.width / scale, height: pixels.height / scale };
  const facePixels = pixels.width * pixels.height;
  const bothPixels = combined.width * combined.height;

  useImperativeHandle(
    ref,
    () => ({
      ready,
      capture: async (side, options) => {
        if (!canCaptureViews) return null;
        const target = side === 'front' ? frontRef : side === 'back' ? backRef : bothRef;
        // AUCUNE taille n'est demandée à la capture : la vue mesure déjà « pixels voulus ÷ densité de
        // l'écran », et la capture travaille à la densité de l'écran. Sur iPhone, une taille passée
        // ici serait comptée en points puis multipliée par 3 : l'image sortirait en 5244 pixels.
        // `expectedPixels` : si l'image sort anormalement légère (toute blanche), le service la refait
        // avec l'autre méthode de dessin d'iOS.
        return captureView(target, {
          format: options?.format ?? 'jpg',
          quality: options?.quality ?? 0.92,
          expectedPixels: side === 'both' ? bothPixels : facePixels,
        });
      },
    }),
    [ready, bothPixels, facePixels],
  );

  // Dans un navigateur la capture n'existe pas : inutile de dessiner la carte une seconde fois.
  if (!canCaptureViews) return null;

  return (
    <View style={styles.stage} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* `collapsable={false}` : la vue doit exister pour de bon côté natif pour être capturée. */}
      <View
        ref={bothRef}
        collapsable={false}
        style={{
          width: combined.width / scale,
          height: combined.height / scale,
          flexDirection: combined.direction,
          alignItems: 'center',
          justifyContent: 'space-evenly',
          backgroundColor: CARD_WHITE,
        }}>
        {sides.includes('front') ? (
          <View ref={frontRef} collapsable={false} style={face}>
            <PostcardFront design={design} width={width} mode="final" />
          </View>
        ) : null}
        {sides.includes('back') ? (
          <View ref={backRef} collapsable={false} style={face}>
            <PostcardBack design={design} width={width} mode="final" />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Hors de l'écran, mais bien présente dans la page : la capture la dessine quand même.
  stage: { position: 'absolute', left: -10000, top: 0, pointerEvents: 'none' },
});
