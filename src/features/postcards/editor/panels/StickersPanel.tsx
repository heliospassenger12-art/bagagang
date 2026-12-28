import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { addStickerLayer, updateLayer } from '@/domain/postcardEdit';
import { isPictureSticker } from '@/domain/postcardPictures';
import { STICKER_META } from '@/domain/postcardStickers';
import { POSTCARD_LIMITS, POSTCARD_STICKER_IDS, type PostcardStickerLayer } from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, SegmentedControl, useTheme, useToast } from '@/ui';

import { StickerArt } from '../../render/ArtSvg';
import { ColorRow } from '../ColorRow';
import { EmojiPicker } from '../EmojiPicker';
import { FieldsSheet, type SheetField } from '../FieldsSheet';
import { OptionTile } from '../OptionTile';
import type { PanelProps } from '../panelTypes';
import { PlacementControls } from '../PlacementControls';

type StickerTab = 'art' | 'emoji';
type StickerPatch = Partial<Omit<PostcardStickerLayer, 'id' | 'kind'>>;

/**
 * Autocollants : dessins recolorables (certains portent un texte) et émojis.
 * Sans autocollant choisi, on en ajoute ; avec, on règle sa couleur, son texte, sa taille et sa place.
 */
export function StickersPanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const { committed, ctx, apply, select, selectedLayer } = editor;
  const [tab, setTab] = useState<StickerTab>('art');
  const [editing, setEditing] = useState(false);
  const layer = selectedLayer?.kind === 'sticker' ? selectedLayer : null;

  const add = (patch: StickerPatch) => {
    // Chaque nouvel autocollant arrive un peu décalé du précédent, pour ne pas le recouvrir.
    const shift = (committed.front.layers.length % 5) * 0.06;
    const result = addStickerLayer(committed, { x: 0.3 + shift, y: 0.3 + shift, ...patch });
    if (!result.id) {
      toast.show(t('postcards.editor.layersFull'), { tone: 'danger' });
      return;
    }
    apply(() => result.design);
    select({ kind: 'layer', id: result.id });
  };

  if (!layer) {
    return (
      <View style={{ gap: spacing.sm }}>
        <SegmentedControl<StickerTab>
          options={[
            { value: 'art', label: t('postcards.editor.stickers.tabs.art') },
            { value: 'emoji', label: t('postcards.editor.stickers.tabs.emoji') },
          ]}
          value={tab}
          onChange={setTab}
          testID="postcard-sticker-tabs"
        />
        {tab === 'art' ? (
          <View style={[styles.grid, { gap: spacing.xs }]} testID="postcard-stickers">
            {POSTCARD_STICKER_IDS.map((art) => {
              const meta = STICKER_META[art];
              const name = t(`postcards.stickers.${art}`);
              return (
                <OptionTile
                  key={art}
                  label={name}
                  onPress={() =>
                    add({
                      mode: 'art',
                      art,
                      // Les autocollants à texte arrivent déjà remplis avec le voyage.
                      text: meta.hasText ? (ctx.destination || name).slice(0, POSTCARD_LIMITS.shortTextLength) : '',
                      subtext: meta.hasSubtext ? ctx.dayLabel : '',
                      size: isPictureSticker(art) ? 0.42 : meta.aspect > 2 ? 0.5 : 0.24,
                    })
                  }
                  accessibilityLabel={t('postcards.editor.stickers.add', { name })}
                  labelWidth={64}
                  testID={`postcard-sticker-${art}`}>
                  <View style={[styles.art, isPictureSticker(art) && styles.picture]}>
                    <StickerArt art={art} color={meta.defaultColor} width={isPictureSticker(art) ? Math.min(66, 58 * meta.aspect) : meta.aspect > 1 ? 52 : 40} />
                  </View>
                </OptionTile>
              );
            })}
          </View>
        ) : (
          <EmojiPicker onPick={(emoji) => add({ mode: 'emoji', emoji, size: 0.2 })} testID="postcard-emoji" />
        )}
      </View>
    );
  }

  const id = layer.id;
  const meta = STICKER_META[layer.art];
  const patch = (change: StickerPatch) => apply((current) => updateLayer(current, id, change));
  const fields: SheetField[] =
    layer.mode === 'art' && meta?.hasText
      ? [
          { key: 'text', label: t('postcards.editor.stickers.text'), value: layer.text, maxLength: POSTCARD_LIMITS.shortTextLength },
          ...(meta.hasSubtext
            ? [{ key: 'subtext', label: t('postcards.editor.stickers.subtext'), value: layer.subtext, maxLength: POSTCARD_LIMITS.shortTextLength }]
            : []),
        ]
      : [];

  return (
    <View style={{ gap: spacing.sm }}>
      {layer.mode === 'art' ? isPictureSticker(layer.art) ? null : (
        <ColorRow label={t('postcards.editor.stickers.color')} value={layer.color} onChange={(color) => patch({ color })} testID="postcard-sticker-color" />
      ) : (
        <EmojiPicker value={layer.emoji} onPick={(emoji) => patch({ emoji })} testID="postcard-emoji-change" />
      )}
      {fields.length > 0 ? (
        <Button
          title={t('postcards.editor.stickers.editText')}
          icon="create-outline"
          variant="tonal"
          size="sm"
          onPress={() => setEditing(true)}
          testID="postcard-sticker-text"
        />
      ) : null}
      <PlacementControls
        editor={editor}
        layer={layer}
        sizeMin={POSTCARD_LIMITS.stickerSizeMin}
        sizeMax={POSTCARD_LIMITS.stickerSizeMax}
        testID="postcard-sticker-place"
      />
      <Button
        title={t('postcards.editor.stickers.another')}
        icon="add"
        variant="ghost"
        size="sm"
        onPress={() => select(null)}
        testID="postcard-sticker-another"
      />
      <FieldsSheet
        visible={editing}
        title={t('postcards.editor.stickers.sheetTitle')}
        fields={fields}
        onClose={() => setEditing(false)}
        onSubmit={(values) => patch({ text: (values.text ?? layer.text).trim(), subtext: (values.subtext ?? layer.subtext).trim() })}
        testID="postcard-sticker-sheet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  picture: { width: 70, height: 62 },
  art: { width: 56, height: 46, alignItems: 'center', justifyContent: 'center' },
});
