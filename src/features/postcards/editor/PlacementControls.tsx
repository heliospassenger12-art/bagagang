import { View } from 'react-native';

import { updateLayer } from '@/domain/postcardEdit';
import type { PostcardLayer } from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, useTheme } from '@/ui';

import { degreesLabel, percentLabel, type PanelProps } from './panelTypes';
import { SliderRow } from './SliderRow';

export interface PlacementControlsProps extends PanelProps {
  layer: PostcardLayer;
  /** Bornes de la taille du calque. */
  sizeMin: number;
  sizeMax: number;
  testID: string;
}

/**
 * Réglages de position d'un calque avec des curseurs et des boutons : taille, rotation, position.
 * Ils font exactement ce que font les gestes (glisser, pincer, tourner) : l'éditeur reste
 * entièrement utilisable sans geste.
 */
export function PlacementControls({ editor, layer, sizeMin, sizeMax, testID }: PlacementControlsProps) {
  const { spacing } = useTheme();
  const { apply, preview } = editor;
  const id = layer.id;

  const slider = (key: 'x' | 'y' | 'rotation' | 'size') => ({
    onPreview: (value: number) => preview((design) => updateLayer(design, id, { [key]: value })),
    onChange: (value: number) => apply((design) => updateLayer(design, id, { [key]: value })),
  });

  return (
    <View style={{ gap: spacing.sm }}>
      <SliderRow
        label={t('postcards.editor.controls.size')}
        value={layer.size}
        min={sizeMin}
        max={sizeMax}
        step={0.01}
        format={percentLabel}
        {...slider('size')}
        testID={`${testID}-size`}
      />
      <SliderRow
        label={t('postcards.editor.controls.rotation')}
        value={layer.rotation}
        min={-180}
        max={180}
        step={5}
        format={degreesLabel}
        {...slider('rotation')}
        testID={`${testID}-rotation`}
      />
      {layer.rotation !== 0 ? (
        <Button
          title={t('postcards.editor.controls.resetRotation')}
          icon="refresh-outline"
          variant="ghost"
          size="sm"
          onPress={() => apply((design) => updateLayer(design, id, { rotation: 0 }))}
          testID={`${testID}-straighten`}
        />
      ) : null}
      <SliderRow
        label={t('postcards.editor.controls.horizontal')}
        value={layer.x}
        min={0}
        max={1}
        step={0.02}
        format={percentLabel}
        {...slider('x')}
        testID={`${testID}-x`}
      />
      <SliderRow
        label={t('postcards.editor.controls.vertical')}
        value={layer.y}
        min={0}
        max={1}
        step={0.02}
        format={percentLabel}
        {...slider('y')}
        testID={`${testID}-y`}
      />
    </View>
  );
}
