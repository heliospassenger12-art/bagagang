import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { updateBack } from '@/domain/postcardEdit';
import { POSTCARD_INKS } from '@/domain/postcardPalette';
import { POSTCARD_FONT_IDS, POSTCARD_LIMITS, TEXT_ALIGNS, defaultBackDesign, type PostcardTextAlign } from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, Chip, SegmentedControl, Text, useTheme } from '@/ui';

import { usePostcardFonts, writingSize } from '../../render/fonts';
import { ColorRow } from '../ColorRow';
import { FieldsSheet } from '../FieldsSheet';
import { FontSample } from '../FontSample';
import { OptionTile } from '../OptionTile';
import { percentLabel, type PanelProps } from '../panelTypes';
import { SliderRow } from '../SliderRow';
import { TileRow } from '../TileRow';

const ALIGN_LABELS = {
  left: 'postcards.editor.text.alignLeft',
  center: 'postcards.editor.text.alignCenter',
  right: 'postcards.editor.text.alignRight',
} as const;

/** Taille « normale » de l'écriture : le curseur affiche 100 % à cette taille. */
const BASE_SIZE = defaultBackDesign().size;

/** Message du verso : le texte, son écriture, son encre, la formule de fin et la signature en texte. */
export function MessagePanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const fontsReady = usePostcardFonts();
  const { design, apply, preview } = editor;
  const { back } = design;
  const [sheet, setSheet] = useState<'message' | 'closing' | null>(null);
  const closings = t('postcards.editor.message.closings').split('|');
  const customClosing = back.closing !== '' && !closings.includes(back.closing);

  return (
    <View style={{ gap: spacing.sm }}>
      <Button
        title={back.message ? t('postcards.editor.message.edit') : t('postcards.editor.message.write')}
        icon="create-outline"
        variant={back.message ? 'tonal' : 'primary'}
        onPress={() => setSheet('message')}
        testID="postcard-message-edit"
      />
      <TileRow label={t('postcards.editor.message.font')} testID="postcard-message-fonts">
        {POSTCARD_FONT_IDS.map((font) => (
          <OptionTile
            key={font}
            label={t(`postcards.fonts.${font}`)}
            selected={back.font === font}
            onPress={() => apply((current) => updateBack(current, { font }))}
            labelWidth={76}
            testID={`postcard-message-font-${font}`}>
            <FontSample font={font} fontsReady={fontsReady} />
          </OptionTile>
        ))}
      </TileRow>
      <SliderRow
        label={t('postcards.editor.controls.size')}
        value={back.size}
        min={POSTCARD_LIMITS.messageSizeMin}
        max={POSTCARD_LIMITS.messageSizeMax}
        step={0.004}
        format={(value) => percentLabel(value / BASE_SIZE)}
        onPreview={(size) => preview((current) => updateBack(current, { size }))}
        onChange={(size) => apply((current) => updateBack(current, { size }))}
        testID="postcard-message-size"
      />
      {writingSize(design) < back.size ? (
        <Text variant="caption" tone="secondary" testID="postcard-message-shrunk">
          {t('postcards.editor.message.shrunk')}
        </Text>
      ) : null}
      <ColorRow
        label={t('postcards.editor.message.ink')}
        value={back.ink}
        colors={POSTCARD_INKS}
        onChange={(ink) => apply((current) => updateBack(current, { ink }))}
        testID="postcard-message-ink"
      />
      <SegmentedControl<PostcardTextAlign>
        options={TEXT_ALIGNS.map((value) => ({ value, label: t(ALIGN_LABELS[value]) }))}
        value={back.align}
        onChange={(align) => apply((current) => updateBack(current, { align }))}
        accessibilityLabel={t('postcards.editor.message.align')}
        testID="postcard-message-align"
      />

      <Text variant="caption" tone="secondary">
        {t('postcards.editor.message.closing')}
      </Text>
      <View style={[styles.wrap, { gap: spacing.xs }]}>
        <Chip
          label={t('postcards.editor.message.closingNone')}
          selected={back.closing === ''}
          onPress={() => apply((current) => updateBack(current, { closing: '' }))}
          testID="postcard-closing-none"
        />
        {closings.map((closing, index) => (
          <Chip
            key={closing}
            label={closing}
            selected={back.closing === closing}
            onPress={() => apply((current) => updateBack(current, { closing }))}
            testID={`postcard-closing-${index}`}
          />
        ))}
        <Chip
          label={customClosing ? back.closing : t('postcards.editor.message.closingCustom')}
          selected={customClosing}
          icon="create-outline"
          onPress={() => setSheet('closing')}
          testID="postcard-closing-custom"
        />
      </View>
      <Button
        title={
          back.signatureText
            ? `${t('postcards.editor.message.signatureText')} : ${back.signatureText}`
            : t('postcards.editor.message.signatureEdit')
        }
        icon="person-outline"
        variant="secondary"
        size="sm"
        onPress={() => setSheet('closing')}
        accessibilityLabel={t('postcards.editor.message.signatureEdit')}
        testID="postcard-signature-text"
      />

      <FieldsSheet
        visible={sheet === 'message'}
        title={t('postcards.editor.message.sheetTitle')}
        fields={[
          {
            key: 'message',
            label: t('postcards.editor.message.label'),
            value: back.message,
            maxLength: POSTCARD_LIMITS.messageLength,
            placeholder: t('postcards.editor.message.placeholder'),
            multiline: true,
          },
        ]}
        onClose={() => setSheet(null)}
        onSubmit={(values) => apply((current) => updateBack(current, { message: values.message }))}
        testID="postcard-message-sheet"
      />
      <FieldsSheet
        visible={sheet === 'closing'}
        title={t('postcards.editor.message.signatureSheet')}
        fields={[
          { key: 'closing', label: t('postcards.editor.message.closingLabel'), value: back.closing, maxLength: POSTCARD_LIMITS.shortTextLength },
          {
            key: 'signatureText',
            label: t('postcards.editor.message.signatureTextLabel'),
            value: back.signatureText,
            maxLength: POSTCARD_LIMITS.shortTextLength,
          },
        ]}
        onClose={() => setSheet(null)}
        onSubmit={(values) =>
          apply((current) => updateBack(current, { closing: values.closing.trim(), signatureText: values.signatureText.trim() }))
        }
        testID="postcard-closing-sheet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
