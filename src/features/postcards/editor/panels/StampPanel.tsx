import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { updateStamp, visibleSlotCount } from '@/domain/postcardEdit';
import { BACK_PAPER_STYLES } from '@/domain/postcardPalette';
import { STAMP_DEFAULT_COLORS } from '@/domain/postcardStickers';
import { POSTCARD_STAMP_IDS, STAMP_MODES, type PostcardStampMode } from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, Chip, SegmentedControl, Text, useTheme } from '@/ui';

import { usePostcardFonts } from '../../render/fonts';
import { StampView } from '../../render/StampView';
import { ColorRow } from '../ColorRow';
import { EmojiPicker } from '../EmojiPicker';
import { FieldsSheet } from '../FieldsSheet';
import { OptionTile } from '../OptionTile';
import type { PanelProps } from '../panelTypes';
import { TileRow } from '../TileRow';

const MODE_LABELS = {
  art: 'postcards.editor.stamp.modeArt',
  emoji: 'postcards.editor.stamp.modeEmoji',
  photo: 'postcards.editor.stamp.modePhoto',
  none: 'postcards.editor.stamp.modeNone',
} as const;

/** Émoji posé d'office quand on passe au timbre « émoji » pour la première fois. */
const FIRST_EMOJI = '✈️';

/** Timbre du verso : un dessin, un émoji ou un morceau d'une photo de la carte, sa mention et sa valeur. */
export function StampPanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const fontsReady = usePostcardFonts();
  const { design, apply } = editor;
  const { stamp, paper } = design.back;
  const [editing, setEditing] = useState(false);
  const lineColor = (BACK_PAPER_STYLES[paper] ?? BACK_PAPER_STYLES.white).line;
  const slots = design.front.photos.slice(0, visibleSlotCount(design));
  const filled = slots.map((slot, index) => (slot.photo ? index : -1)).filter((index) => index >= 0);

  const setMode = (mode: PostcardStampMode) =>
    apply((current) => {
      const now = current.back.stamp;
      if (mode === 'emoji' && !now.emoji) return updateStamp(current, { mode, emoji: FIRST_EMOJI });
      if (mode === 'photo' && !filled.includes(now.photoSlot)) return updateStamp(current, { mode, photoSlot: filled[0] ?? 0 });
      return updateStamp(current, { mode });
    });

  return (
    <View style={{ gap: spacing.sm }}>
      <SegmentedControl<PostcardStampMode>
        options={STAMP_MODES.map((value) => ({ value, label: t(MODE_LABELS[value]) }))}
        value={stamp.mode}
        onChange={setMode}
        accessibilityLabel={t('postcards.editor.stamp.mode')}
        testID="postcard-stamp-mode"
      />

      {stamp.mode === 'art' ? (
        <TileRow testID="postcard-stamps">
          {POSTCARD_STAMP_IDS.map((art) => {
            const selected = stamp.art === art;
            const name = t(`postcards.stamps.${art}`);
            return (
              <OptionTile
                key={art}
                label={name}
                selected={selected}
                onPress={() => apply((current) => updateStamp(current, { mode: 'art', art, color: STAMP_DEFAULT_COLORS[art] }))}
                accessibilityLabel={t('postcards.editor.stamp.art', { name })}
                testID={`postcard-stamp-${art}`}>
                <StampView
                  stamp={{ ...stamp, mode: 'art', art, color: selected ? stamp.color : STAMP_DEFAULT_COLORS[art], label: '', value: '' }}
                  width={44}
                  photoSlot={null}
                  lineColor={lineColor}
                  fontsReady={fontsReady}
                  fast
                />
              </OptionTile>
            );
          })}
        </TileRow>
      ) : null}

      {stamp.mode === 'emoji' ? (
        <EmojiPicker value={stamp.emoji} onPick={(emoji) => apply((current) => updateStamp(current, { mode: 'emoji', emoji }))} testID="postcard-stamp-emoji" />
      ) : null}

      {stamp.mode === 'photo' ? (
        filled.length > 0 ? (
          <View style={{ gap: 2 }}>
            <Text variant="caption" tone="secondary">
              {t('postcards.editor.stamp.photoFrom')}
            </Text>
            <View style={[styles.wrap, { gap: spacing.xs }]}>
              {filled.map((index) => (
                <Chip
                  key={index}
                  label={t('postcards.editor.photos.slot', { index: index + 1 })}
                  icon="image"
                  selected={stamp.photoSlot === index}
                  onPress={() => apply((current) => updateStamp(current, { photoSlot: index }))}
                  testID={`postcard-stamp-photo-${index}`}
                />
              ))}
            </View>
          </View>
        ) : (
          <Text variant="footnote" tone="secondary" testID="postcard-stamp-no-photo">
            {t('postcards.editor.stamp.noPhoto')}
          </Text>
        )
      ) : null}

      {stamp.mode === 'none' ? (
        <Text variant="footnote" tone="secondary">
          {t('postcards.editor.stamp.noneHint')}
        </Text>
      ) : (
        <>
          <ColorRow
            label={t('postcards.editor.stamp.color')}
            value={stamp.color}
            onChange={(color) => apply((current) => updateStamp(current, { color }))}
            testID="postcard-stamp-color"
          />
          <Button
            title={t('postcards.editor.stamp.editTexts')}
            icon="create-outline"
            variant="tonal"
            size="sm"
            onPress={() => setEditing(true)}
            testID="postcard-stamp-texts"
          />
          <Text variant="caption" tone="secondary">
            {t('postcards.editor.stamp.decorative')}
          </Text>
        </>
      )}

      <FieldsSheet
        visible={editing}
        title={t('postcards.editor.stamp.sheetTitle')}
        fields={[
          {
            key: 'label',
            label: t('postcards.editor.stamp.label'),
            value: stamp.label,
            maxLength: 24,
            placeholder: t('postcards.editor.stamp.labelPlaceholder'),
          },
          {
            key: 'value',
            label: t('postcards.editor.stamp.value'),
            value: stamp.value,
            maxLength: 16,
            placeholder: t('postcards.editor.stamp.valuePlaceholder'),
          },
        ]}
        note={t('postcards.editor.stamp.decorative')}
        onClose={() => setEditing(false)}
        onSubmit={(values) => apply((current) => updateStamp(current, { label: values.label.trim(), value: values.value.trim() }))}
        testID="postcard-stamp-sheet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
