import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { addTextLayer, updateLayer } from '@/domain/postcardEdit';
import { CARD_INK, CARD_WHITE } from '@/domain/postcardPalette';
import {
  POSTCARD_FONT_IDS,
  POSTCARD_LIMITS,
  TEXT_ALIGNS,
  TEXT_EFFECTS,
  TEXT_PLATES,
  type PostcardTextAlign,
  type PostcardTextEffect,
  type PostcardTextLayer,
  type PostcardTextPlate,
} from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, Chip, SegmentedControl, SwitchRow, Text, useTheme, useToast } from '@/ui';

import { usePostcardFonts } from '../../render/fonts';
import { ColorRow } from '../ColorRow';
import { FieldsSheet } from '../FieldsSheet';
import { FontSample } from '../FontSample';
import { OptionTile } from '../OptionTile';
import { percentLabel, type PanelProps } from '../panelTypes';
import { PlacementControls } from '../PlacementControls';
import { SliderRow } from '../SliderRow';
import { TileRow } from '../TileRow';

type TextTab = 'content' | 'font' | 'style' | 'place';
type TextPatch = Partial<Omit<PostcardTextLayer, 'id' | 'kind'>>;

const ALIGN_LABELS = {
  left: 'postcards.editor.text.alignLeft',
  center: 'postcards.editor.text.alignCenter',
  right: 'postcards.editor.text.alignRight',
} as const;
const EFFECT_LABELS = {
  none: 'postcards.editor.text.effectNone',
  shadow: 'postcards.editor.text.effectShadow',
  outline: 'postcards.editor.text.effectOutline',
} as const;
const PLATE_LABELS = {
  none: 'postcards.editor.text.plateNone',
  pill: 'postcards.editor.text.platePill',
  ribbon: 'postcards.editor.text.plateRibbon',
  label: 'postcards.editor.text.plateLabel',
} as const;

/**
 * Textes du recto. Sans texte choisi : boutons pour en ajouter et liste des textes de la carte.
 * Avec un texte choisi : son contenu, sa police, son style et sa position, en quatre onglets.
 */
export function TextPanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const fontsReady = usePostcardFonts();
  const { design, committed, apply, preview, select, selectedLayer } = editor;
  const [tab, setTab] = useState<TextTab>('content');
  const [editing, setEditing] = useState(false);
  const layer = selectedLayer?.kind === 'text' ? selectedLayer : null;
  const texts = design.front.layers.filter((item): item is PostcardTextLayer => item.kind === 'text');

  /** Ajoute un texte prêt à l'emploi, le sélectionne et ouvre aussitôt sa saisie. */
  const add = (patch: TextPatch) => {
    const result = addTextLayer(committed, { text: t('postcards.editor.text.defaultText'), ...patch });
    if (!result.id) {
      toast.show(t('postcards.editor.layersFull'), { tone: 'danger' });
      return;
    }
    apply(() => result.design);
    select({ kind: 'layer', id: result.id });
    setTab('content');
    setEditing(true);
  };

  if (!layer) {
    return (
      <View style={{ gap: spacing.sm }}>
        <Text variant="caption" tone="secondary">
          {t('postcards.editor.text.add')}
        </Text>
        <View style={[styles.wrap, { gap: spacing.xs }]}>
          <Button
            title={t('postcards.editor.text.addTitle')}
            icon="text"
            variant="tonal"
            size="sm"
            onPress={() => add({ font: 'bebas', size: 0.16, y: 0.2, uppercase: true, effect: 'shadow', effectColor: CARD_INK, color: CARD_WHITE })}
            testID="postcard-text-add-title"
          />
          <Button
            title={t('postcards.editor.text.addNote')}
            icon="pencil"
            variant="tonal"
            size="sm"
            onPress={() => add({ font: 'caveat', size: 0.11, y: 0.8, rotation: -4, effect: 'outline', effectColor: CARD_WHITE })}
            testID="postcard-text-add-note"
          />
          <Button
            title={t('postcards.editor.text.addLabel')}
            icon="pricetag-outline"
            variant="tonal"
            size="sm"
            onPress={() => add({ font: 'elite', size: 0.06, y: 0.5, width: 0.5, plate: 'label', plateColor: CARD_WHITE })}
            testID="postcard-text-add-label"
          />
        </View>
        {texts.length > 0 ? (
          <View style={[styles.wrap, { gap: spacing.xs }]}>
            {texts.map((item) => (
              <Chip
                key={item.id}
                label={item.text.length > 18 ? `${item.text.slice(0, 18)}…` : item.text}
                icon="create-outline"
                onPress={() => select({ kind: 'layer', id: item.id })}
                accessibilityLabel={t('postcards.render.textLayer', { text: item.text })}
                testID={`postcard-text-chip-${item.id}`}
              />
            ))}
          </View>
        ) : (
          <Text variant="footnote" tone="secondary">
            {t('postcards.editor.text.empty')}
          </Text>
        )}
      </View>
    );
  }

  const id = layer.id;
  const patch = (change: TextPatch) => apply((current) => updateLayer(current, id, change));
  const slider = (key: 'size' | 'spacing' | 'width') => ({
    onPreview: (value: number) => preview((current) => updateLayer(current, id, { [key]: value })),
    onChange: (value: number) => patch({ [key]: value }),
  });

  return (
    <View style={{ gap: spacing.sm }}>
      <SegmentedControl<TextTab>
        options={[
          { value: 'content', label: t('postcards.editor.text.tabs.content') },
          { value: 'font', label: t('postcards.editor.text.tabs.font') },
          { value: 'style', label: t('postcards.editor.text.tabs.style') },
          { value: 'place', label: t('postcards.editor.text.tabs.place') },
        ]}
        value={tab}
        onChange={setTab}
        testID="postcard-text-tabs"
      />

      {tab === 'content' ? (
        <>
          <Button
            title={t('postcards.editor.text.edit')}
            icon="create-outline"
            variant="tonal"
            onPress={() => setEditing(true)}
            testID="postcard-text-edit"
          />
          <SegmentedControl<PostcardTextAlign>
            options={TEXT_ALIGNS.map((value) => ({ value, label: t(ALIGN_LABELS[value]) }))}
            value={layer.align}
            onChange={(align) => patch({ align })}
            accessibilityLabel={t('postcards.editor.text.align')}
            testID="postcard-text-align"
          />
          <SwitchRow
            label={t('postcards.editor.text.uppercase')}
            value={layer.uppercase}
            onValueChange={(uppercase) => patch({ uppercase })}
            testID="postcard-text-uppercase"
          />
        </>
      ) : null}

      {tab === 'font' ? (
        <>
          <TileRow label={t('postcards.editor.text.font')} testID="postcard-text-fonts">
            {POSTCARD_FONT_IDS.map((font) => (
              <OptionTile
                key={font}
                label={t(`postcards.fonts.${font}`)}
                selected={layer.font === font}
                onPress={() => patch({ font })}
                labelWidth={76}
                testID={`postcard-text-font-${font}`}>
                <FontSample font={font} fontsReady={fontsReady} />
              </OptionTile>
            ))}
          </TileRow>
          <SliderRow
            label={t('postcards.editor.controls.size')}
            value={layer.size}
            min={POSTCARD_LIMITS.textSizeMin}
            max={POSTCARD_LIMITS.textSizeMax}
            step={0.01}
            format={percentLabel}
            {...slider('size')}
            testID="postcard-text-size"
          />
          <SliderRow
            label={t('postcards.editor.controls.spacing')}
            value={layer.spacing}
            min={POSTCARD_LIMITS.spacingMin}
            max={POSTCARD_LIMITS.spacingMax}
            step={0.02}
            format={percentLabel}
            {...slider('spacing')}
            testID="postcard-text-spacing"
          />
        </>
      ) : null}

      {tab === 'style' ? (
        <>
          <ColorRow label={t('postcards.editor.text.color')} value={layer.color} onChange={(color) => patch({ color })} testID="postcard-text-color" />
          <SegmentedControl<PostcardTextEffect>
            options={TEXT_EFFECTS.map((value) => ({ value, label: t(EFFECT_LABELS[value]) }))}
            value={layer.effect}
            onChange={(effect) => patch({ effect })}
            accessibilityLabel={t('postcards.editor.text.effect')}
            testID="postcard-text-effect"
          />
          {layer.effect !== 'none' ? (
            <ColorRow
              label={t('postcards.editor.text.effectColor')}
              value={layer.effectColor}
              onChange={(effectColor) => patch({ effectColor })}
              testID="postcard-text-effect-color"
            />
          ) : null}
          <SegmentedControl<PostcardTextPlate>
            options={TEXT_PLATES.map((value) => ({ value, label: t(PLATE_LABELS[value]) }))}
            value={layer.plate}
            onChange={(plate) => patch({ plate })}
            accessibilityLabel={t('postcards.editor.text.plate')}
            testID="postcard-text-plate"
          />
          {layer.plate !== 'none' ? (
            <ColorRow
              label={t('postcards.editor.text.plateColor')}
              value={layer.plateColor}
              onChange={(plateColor) => patch({ plateColor })}
              testID="postcard-text-plate-color"
            />
          ) : null}
        </>
      ) : null}

      {tab === 'place' ? (
        <>
          <PlacementControls
            editor={editor}
            layer={layer}
            sizeMin={POSTCARD_LIMITS.textSizeMin}
            sizeMax={POSTCARD_LIMITS.textSizeMax}
            testID="postcard-text-place"
          />
          <SliderRow
            label={t('postcards.editor.controls.width')}
            value={layer.width}
            min={POSTCARD_LIMITS.textWidthMin}
            max={POSTCARD_LIMITS.textWidthMax}
            step={0.05}
            format={percentLabel}
            {...slider('width')}
            testID="postcard-text-width"
          />
        </>
      ) : null}

      <FieldsSheet
        visible={editing}
        title={t('postcards.editor.text.sheetTitle')}
        fields={[
          {
            key: 'text',
            label: t('postcards.editor.text.sheetTitle'),
            value: layer.text,
            maxLength: POSTCARD_LIMITS.textLength,
            placeholder: t('postcards.editor.text.placeholder'),
            multiline: true,
          },
        ]}
        onClose={() => setEditing(false)}
        onSubmit={(values) => {
          // Un texte vidé garde son ancien contenu : pour l'enlever, il y a le bouton Supprimer.
          const text = values.text.trim();
          if (text) patch({ text });
        }}
        testID="postcard-text-sheet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
