import { StyleSheet, View } from 'react-native';

import { clearSlotPhoto, setLayout, setSlotCrop, visibleSlotCount } from '@/domain/postcardEdit';
import { layoutSlots } from '@/domain/postcardLayouts';
import { POSTCARD_LAYOUT_IDS, POSTCARD_LIMITS, cardSize } from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, Chip, Text, useTheme } from '@/ui';

import { OptionTile } from '../OptionTile';
import { percentLabel, type PanelProps } from '../panelTypes';
import { SliderRow } from '../SliderRow';
import { TileRow } from '../TileRow';

export interface PhotosPanelProps extends PanelProps {
  /** Ouvre le choix d'une photo (albums, photothèque, appareil) pour cet emplacement. */
  onPickPhoto: (slot: number) => void;
}

const SCHEMA_HEIGHT = 36;

/** Mise en page, choix des photos et recadrage (zoom, position) de chaque emplacement. */
export function PhotosPanel({ editor, onPickPhoto }: PhotosPanelProps) {
  const { colors, spacing } = useTheme();
  const { design, committed, apply, preview, select, activeSlot } = editor;
  const count = visibleSlotCount(design);
  const slot = design.front.photos[activeSlot];
  const shape = cardSize(design.orientation, 100);
  const schemaWidth = (SCHEMA_HEIGHT * shape.width) / shape.height;

  const crop = (key: 'zoom' | 'offsetX' | 'offsetY') => ({
    onPreview: (value: number) => preview((current) => setSlotCrop(current, activeSlot, { [key]: value })),
    onChange: (value: number) => apply((current) => setSlotCrop(current, activeSlot, { [key]: value })),
  });

  return (
    <View style={{ gap: spacing.sm }}>
      <TileRow label={t('postcards.editor.photos.layout')} testID="postcard-layouts">
        {POSTCARD_LAYOUT_IDS.map((id) => {
          const selected = committed.front.layout === id;
          return (
            <OptionTile
              key={id}
              label={t(`postcards.layouts.${id}`)}
              selected={selected}
              onPress={() => apply((current) => setLayout(current, id))}
              testID={`postcard-layout-${id}`}>
              {/* Petit schéma de la mise en page : un rectangle par photo. */}
              <View style={{ width: schemaWidth, height: SCHEMA_HEIGHT, backgroundColor: colors.surfaceAlt, borderRadius: 3, overflow: 'hidden' }}>
                {layoutSlots(id, design.orientation).map((box, index) => (
                  <View
                    key={index}
                    style={{
                      position: 'absolute',
                      left: box.x * schemaWidth,
                      top: box.y * SCHEMA_HEIGHT,
                      width: box.w * schemaWidth,
                      height: box.h * SCHEMA_HEIGHT,
                      borderRadius: box.shape === 'circle' ? SCHEMA_HEIGHT : 1.5,
                      backgroundColor: selected ? colors.primary : colors.textTertiary,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.surface,
                      transform: box.rotation ? [{ rotate: `${box.rotation}deg` }] : undefined,
                    }}
                  />
                ))}
              </View>
            </OptionTile>
          );
        })}
      </TileRow>

      {count > 1 ? (
        <View style={[styles.wrap, { gap: spacing.xs }]} accessibilityLabel={t('postcards.editor.photos.slots')}>
          {Array.from({ length: count }, (_, index) => (
            <Chip
              key={index}
              label={t('postcards.editor.photos.slot', { index: index + 1 })}
              icon={design.front.photos[index]?.photo ? 'image' : 'add'}
              selected={index === activeSlot}
              onPress={() => select({ kind: 'slot', index })}
              testID={`postcard-slot-chip-${index}`}
            />
          ))}
        </View>
      ) : null}

      {slot?.photo ? (
        <>
          <View style={[styles.wrap, { gap: spacing.xs }]}>
            <Button
              title={t('postcards.editor.photos.replace')}
              icon="swap-horizontal"
              variant="tonal"
              size="sm"
              onPress={() => onPickPhoto(activeSlot)}
              testID="postcard-photo-replace"
            />
            <Button
              title={t('postcards.editor.photos.recenter')}
              icon="scan-outline"
              variant="secondary"
              size="sm"
              onPress={() => apply((current) => setSlotCrop(current, activeSlot, { zoom: 1, offsetX: 0, offsetY: 0 }))}
              disabled={slot.zoom === 1 && slot.offsetX === 0 && slot.offsetY === 0}
              testID="postcard-photo-recenter"
            />
            <Button
              title={t('postcards.editor.photos.remove')}
              icon="trash-outline"
              variant="ghost"
              size="sm"
              onPress={() => apply((current) => clearSlotPhoto(current, activeSlot))}
              testID="postcard-photo-remove"
            />
          </View>
          <SliderRow
            label={t('postcards.editor.controls.zoom')}
            value={slot.zoom}
            min={POSTCARD_LIMITS.zoomMin}
            max={POSTCARD_LIMITS.zoomMax}
            step={0.1}
            format={percentLabel}
            {...crop('zoom')}
            testID="postcard-photo-zoom"
          />
          <SliderRow
            label={t('postcards.editor.controls.horizontal')}
            value={slot.offsetX}
            min={-1}
            max={1}
            step={0.1}
            format={percentLabel}
            {...crop('offsetX')}
            testID="postcard-photo-x"
          />
          <SliderRow
            label={t('postcards.editor.controls.vertical')}
            value={slot.offsetY}
            min={-1}
            max={1}
            step={0.1}
            format={percentLabel}
            {...crop('offsetY')}
            testID="postcard-photo-y"
          />
        </>
      ) : (
        <View style={{ gap: spacing.xs }}>
          <Text variant="footnote" tone="secondary">
            {t('postcards.editor.photos.emptySlotHint')}
          </Text>
          <Button
            title={t('postcards.editor.photos.choose')}
            icon="images-outline"
            onPress={() => onPickPhoto(activeSlot)}
            testID="postcard-photo-choose"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
