import { StyleSheet, View } from 'react-native';

import { setAllFilters, setSlotFilter, visibleSlotCount } from '@/domain/postcardEdit';
import { POSTCARD_FILTER_IDS } from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, Chip, Text, useTheme } from '@/ui';

import { FilteredPhoto } from '../../render/FilteredPhoto';
import { OptionTile } from '../OptionTile';
import type { PanelProps } from '../panelTypes';
import { TileRow } from '../TileRow';

const THUMB = 58;
const NO_CROP = { zoom: 1, offsetX: 0, offsetY: 0 };

/** Filtres photo : chaque vignette montre la photo choisie avec le filtre réellement appliqué. */
export function FiltersPanel({ editor }: PanelProps) {
  const { spacing, radius } = useTheme();
  const { committed, apply, select, activeSlot } = editor;
  const count = visibleSlotCount(committed);
  const slots = committed.front.photos.slice(0, count);
  const slot = slots[activeSlot];
  const filled = slots.filter((item) => item.photo).length;

  if (filled === 0) {
    return (
      <Text variant="footnote" tone="secondary" testID="postcard-filters-empty">
        {t('postcards.editor.filters.noPhoto')}
      </Text>
    );
  }

  // L'emplacement choisi est vide : on montre l'effet sur la première photo de la carte.
  const sample = slot?.photo ?? slots.find((item) => item.photo)?.photo ?? null;
  const current = slot?.filter ?? 'none';

  return (
    <View style={{ gap: spacing.sm }}>
      {count > 1 ? (
        <View style={[styles.wrap, { gap: spacing.xs }]}>
          {slots.map((_, index) => (
            <Chip
              key={index}
              label={t('postcards.editor.photos.slot', { index: index + 1 })}
              selected={index === activeSlot}
              onPress={() => select({ kind: 'slot', index })}
              testID={`postcard-filter-slot-${index}`}
            />
          ))}
        </View>
      ) : null}
      <TileRow label={t('postcards.editor.filters.forSlot', { index: activeSlot + 1 })} testID="postcard-filters">
        {POSTCARD_FILTER_IDS.map((id) => (
          <OptionTile
            key={id}
            label={t(`postcards.filters.${id}`)}
            selected={current === id}
            onPress={() => apply((design) => setSlotFilter(design, activeSlot, id))}
            testID={`postcard-filter-${id}`}>
            <View style={{ width: THUMB, height: THUMB, borderRadius: radius.sm, overflow: 'hidden' }}>
              {sample ? <FilteredPhoto photo={sample} width={THUMB} height={THUMB} crop={NO_CROP} filter={id} /> : null}
            </View>
          </OptionTile>
        ))}
      </TileRow>
      {filled > 1 ? (
        <Button
          title={t('postcards.editor.filters.applyAll')}
          icon="copy-outline"
          variant="tonal"
          size="sm"
          onPress={() => apply((design) => setAllFilters(design, current))}
          testID="postcard-filter-all"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
