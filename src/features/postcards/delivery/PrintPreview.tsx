import { StyleSheet, View } from 'react-native';

import { CARD_INK, CARD_WHITE } from '@/domain/postcardPalette';
import type { PrintPlan } from '@/domain/postcardPrint';
import type { PostcardDesign } from '@/domain/postcards';
import { hairline, useTheme } from '@/ui';

import { PostcardBack } from '../render/PostcardBack';
import { PostcardFront } from '../render/PostcardFront';

export interface PrintPreviewProps {
  plan: PrintPlan;
  design: PostcardDesign;
  /** Largeur disponible, en points. */
  width: number;
  /** Hauteur maximale d'une page, en points. */
  maxHeight?: number;
  accessibilityLabel: string;
  testID?: string;
}

const PAGE_GAP = 12;

/**
 * Aperçu en petit de ce qui sortira de l'imprimante : chaque page est une feuille blanche où la
 * carte est dessinée à sa vraie place, avec les traits de coupe. Le papier reste blanc en thème
 * sombre : c'est une feuille, pas un morceau de l'interface.
 */
export function PrintPreview({ plan, design, width, maxHeight = 190, accessibilityLabel, testID }: PrintPreviewProps) {
  const { colors } = useTheme();
  const count = plan.pages.length;
  const usable = Math.max(0, width - PAGE_GAP * (count - 1));
  // Points d'écran par millimètre de papier.
  const scale = Math.min(maxHeight / plan.pageHeightMm, usable / (plan.pageWidthMm * count));
  if (!(scale > 0)) return null;
  const markWidth = Math.max(hairline, 1);

  return (
    <View
      style={[styles.row, { gap: PAGE_GAP }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      testID={testID}>
      {plan.pages.map((page, pageIndex) => (
        <View
          key={pageIndex}
          style={[
            styles.page,
            {
              width: plan.pageWidthMm * scale,
              height: plan.pageHeightMm * scale,
              backgroundColor: CARD_WHITE,
              borderColor: colors.border,
            },
          ]}>
          {page.images.map((image) => (
            <View key={image.side} style={[styles.absolute, { left: image.x * scale, top: image.y * scale }]}>
              {image.side === 'front' ? (
                <PostcardFront design={design} width={image.w * scale} mode="final" fast />
              ) : (
                <PostcardBack design={design} width={image.w * scale} mode="final" fast />
              )}
            </View>
          ))}
          {page.marks.map((mark, markIndex) => (
            <View
              key={markIndex}
              style={[
                styles.absolute,
                {
                  left: Math.min(mark.x1, mark.x2) * scale,
                  top: Math.min(mark.y1, mark.y2) * scale,
                  width: Math.max(markWidth, Math.abs(mark.x2 - mark.x1) * scale),
                  height: Math.max(markWidth, Math.abs(mark.y2 - mark.y1) * scale),
                  backgroundColor: CARD_INK,
                },
              ]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  page: { overflow: 'hidden', borderWidth: 1 },
  absolute: { position: 'absolute' },
});
