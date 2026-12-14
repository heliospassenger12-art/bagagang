import { StyleSheet, View } from 'react-native';

import { backZones } from '@/domain/postcardBack';
import { addSignatureStroke, canAddStroke, clearSignature, setSignaturePen, undoSignatureStroke } from '@/domain/postcardEdit';
import { BACK_PAPER_STYLES, POSTCARD_INKS } from '@/domain/postcardPalette';
import { cardSize } from '@/domain/postcards';
import { t, tn } from '@/i18n';
import { Chip, IconButton, Text, confirm, useTheme, useToast } from '@/ui';

import { ColorRow } from '../ColorRow';
import type { PanelProps } from '../panelTypes';
import { SignaturePad } from '../SignaturePad';

const PENS = [
  { key: 'thin', width: 0.006, label: 'postcards.editor.signature.thin' },
  { key: 'medium', width: 0.01, label: 'postcards.editor.signature.medium' },
  { key: 'thick', width: 0.016, label: 'postcards.editor.signature.thick' },
] as const;

/**
 * Signature dessinée au doigt : stylo (couleur, épaisseur), annulation du dernier trait, effacement.
 * Ce panneau ne défile pas : faire glisser le doigt y dessine toujours.
 */
export function SignaturePanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const { design, apply } = editor;
  const { signature, paper } = design.back;
  const style = BACK_PAPER_STYLES[paper] ?? BACK_PAPER_STYLES.white;
  const zone = backZones(design.orientation).signature;
  const card = cardSize(design.orientation, 1000);
  const aspect = (zone.w * card.width) / (zone.h * card.height);
  // Même proportion que sur la carte, où l'épaisseur est une fraction du petit côté.
  const penRatio = (signature.width * card.unit) / (zone.w * card.width);
  const count = signature.strokes.length;

  const clear = async () => {
    const ok = await confirm({
      title: t('postcards.editor.signature.clearTitle'),
      confirmLabel: t('postcards.editor.signature.clearConfirm'),
      destructive: true,
    });
    if (ok) apply((current) => clearSignature(current));
  };

  return (
    <View style={[styles.fill, { gap: spacing.xs }]}>
      <SignaturePad
        strokes={signature.strokes}
        color={signature.color}
        penRatio={penRatio}
        aspect={aspect}
        paper={style.base}
        lineColor={style.line}
        onStroke={(points) => {
          if (!canAddStroke(design)) {
            toast.show(t('postcards.editor.signature.full'), { tone: 'danger' });
            return;
          }
          apply((current) => addSignatureStroke(current, points));
        }}
        testID="postcard-signature-pad"
      />
      <View style={[styles.row, { gap: spacing.xs }]}>
        <View style={[styles.row, styles.grow, { gap: spacing.xs }]} accessibilityLabel={t('postcards.editor.signature.thickness')}>
          {PENS.map((pen) => (
            <Chip
              key={pen.key}
              label={t(pen.label)}
              selected={Math.abs(signature.width - pen.width) < 0.0015}
              onPress={() => apply((current) => setSignaturePen(current, { width: pen.width }))}
              testID={`postcard-signature-pen-${pen.key}`}
            />
          ))}
        </View>
        <Text variant="caption" tone="secondary" testID="postcard-signature-count">
          {tn('postcards.editor.signature.strokes', count)}
        </Text>
        <IconButton
          icon="arrow-undo"
          size="sm"
          filled
          onPress={() => apply((current) => undoSignatureStroke(current))}
          disabled={count === 0}
          accessibilityLabel={t('postcards.editor.signature.undo')}
          testID="postcard-signature-undo"
        />
        <IconButton
          icon="trash-outline"
          size="sm"
          filled
          tone="danger"
          onPress={() => void clear()}
          disabled={count === 0}
          accessibilityLabel={t('postcards.editor.signature.clear')}
          testID="postcard-signature-clear"
        />
      </View>
      <ColorRow
        label={t('postcards.editor.signature.pen')}
        value={signature.color}
        colors={POSTCARD_INKS}
        onChange={(color) => apply((current) => setSignaturePen(current, { color }))}
        testID="postcard-signature-color"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
});
