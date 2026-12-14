import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { setOrientation } from '@/domain/postcardEdit';
import { POSTCARD_TEMPLATE_IDS, applyTemplate, surpriseDesign } from '@/domain/postcardTemplates';
import { cardSize, type PostcardOrientation } from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, SegmentedControl, Text, useTheme } from '@/ui';

import { PostcardFront } from '../../render/PostcardFront';
import { OptionTile } from '../OptionTile';
import type { PanelProps } from '../panelTypes';
import { TileRow } from '../TileRow';

/** Hauteur des vignettes de modèle ; leur largeur suit le format de la carte. */
const THUMB_HEIGHT = 66;

/**
 * Modèles en un geste. Chaque vignette montre VOTRE carte avec le modèle appliqué (mêmes photos,
 * même message) : ce que l'on voit est ce que l'on obtient.
 */
export function TemplatesPanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const { committed, ctx, apply } = editor;

  const previews = useMemo(
    () => POSTCARD_TEMPLATE_IDS.map((id) => ({ id, design: applyTemplate(committed, id, ctx) })),
    [committed, ctx],
  );
  const shape = cardSize(committed.orientation, 100);
  const thumbWidth = (THUMB_HEIGHT * shape.width) / shape.height;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <SegmentedControl<PostcardOrientation>
          options={[
            { value: 'landscape', label: t('postcards.editor.templates.landscape') },
            { value: 'portrait', label: t('postcards.editor.templates.portrait') },
          ]}
          value={committed.orientation}
          onChange={(orientation) => apply((design) => setOrientation(design, orientation))}
          accessibilityLabel={t('postcards.editor.templates.format')}
          style={styles.grow}
          testID="postcard-orientation"
        />
        <Button
          title={t('postcards.editor.templates.surprise')}
          icon="shuffle"
          variant="tonal"
          size="sm"
          onPress={() => apply((design) => surpriseDesign(design, ctx, Math.random))}
          testID="postcard-surprise"
        />
      </View>
      <TileRow testID="postcard-templates">
        {previews.map(({ id, design }) => (
          <OptionTile
            key={id}
            label={t(`postcards.templates.${id}`)}
            selected={committed.templateId === id}
            onPress={() => apply((current) => applyTemplate(current, id, ctx))}
            accessibilityLabel={t('postcards.editor.templates.apply', { name: t(`postcards.templates.${id}`) })}
            // En portrait la vignette est étroite : le nom garde une largeur lisible et peut tenir sur deux lignes.
            labelWidth={Math.max(thumbWidth + 8, 64)}
            labelLines={2}
            testID={`postcard-template-${id}`}>
            <PostcardFront design={design} width={thumbWidth} fast />
          </OptionTile>
        ))}
      </TileRow>
      <Text variant="caption" tone="secondary">
        {t('postcards.editor.templates.keepNote')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
});
