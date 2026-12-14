import { useMemo } from 'react';
import { View } from 'react-native';

import { setFrame } from '@/domain/postcardEdit';
import { CARD_MATERIALS, CARD_WHITE } from '@/domain/postcardPalette';
import { POSTCARD_FRAME_IDS, createBlankDesign, type PostcardDesign, type PostcardFrameId } from '@/domain/postcards';
import { t } from '@/i18n';
import { Text, useTheme } from '@/ui';

import { PostcardFront } from '../../render/PostcardFront';
import { ColorRow } from '../ColorRow';
import { OptionTile } from '../OptionTile';
import type { PanelProps } from '../panelTypes';
import { TileRow } from '../TileRow';

/** Cadres dont la couleur se choisit. */
const COLORED: readonly PostcardFrameId[] = ['white', 'polaroid', 'stamp', 'tape', 'double'];

/** Cadre posé autour de chaque photo : bordure, polaroïd, dentelé, scotch, double filet, ombre… */
export function FramePanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const { committed, apply } = editor;
  const { frame, frameColor } = committed.front;

  // Chaque vignette est une mini-carte dessinée par le vrai moteur, avec la première photo de la carte.
  const samples = useMemo(() => {
    const base = createBlankDesign('landscape');
    const first = committed.front.photos.find((slot) => slot.photo) ?? base.front.photos[0];
    const photos = base.front.photos.map((slot, index) => (index === 0 ? first : slot));
    return POSTCARD_FRAME_IDS.map((id): { id: PostcardFrameId; design: PostcardDesign } => ({
      id,
      design: {
        ...base,
        front: { ...base.front, layout: 'framed', frame: id, frameColor: colorFor(id, frame, frameColor), background: committed.front.background, photos },
      },
    }));
  }, [committed.front.photos, committed.front.background, frame, frameColor]);

  return (
    <View style={{ gap: spacing.sm }}>
      <TileRow label={t('postcards.editor.frame.style')} testID="postcard-frames">
        {samples.map(({ id, design }) => (
          <OptionTile
            key={id}
            label={t(`postcards.frames.${id}`)}
            selected={frame === id}
            onPress={() => apply((current) => setFrame(current, id, colorFor(id, current.front.frame, current.front.frameColor)))}
            testID={`postcard-frame-${id}`}>
            <PostcardFront design={design} width={84} fast />
          </OptionTile>
        ))}
      </TileRow>
      {COLORED.includes(frame) ? (
        <ColorRow
          label={frame === 'tape' ? t('postcards.editor.frame.tapeColor') : t('postcards.editor.frame.color')}
          value={frameColor}
          onChange={(color) => apply((current) => setFrame(current, current.front.frame, color))}
          testID="postcard-frame-color"
        />
      ) : (
        <Text variant="caption" tone="secondary">
          {t('postcards.editor.frame.noColor')}
        </Text>
      )}
    </View>
  );
}

/**
 * Couleur proposée en changeant de cadre : le scotch arrive en jaune pâle (un scotch blanc ne se
 * verrait pas), et l'on revient au blanc en le quittant. Une couleur choisie à la main est gardée.
 */
function colorFor(next: PostcardFrameId, current: PostcardFrameId, color: string): string {
  if (next === current) return color;
  if (next === 'tape') return color.toUpperCase() === CARD_WHITE ? CARD_MATERIALS.tape : color;
  if (current === 'tape' && color.toUpperCase() === CARD_MATERIALS.tape.toUpperCase()) return CARD_WHITE;
  return color;
}
