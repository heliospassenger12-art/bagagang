import { Image } from 'expo-image';
import { useId } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, FeColorMatrix, Filter, Image as SvgImage } from 'react-native-svg';

import { MONTAGE_FILTERS } from '@/domain/montageEdit';
import { matrixValues, montageFilter } from '@/domain/montageLook';
import type { MediaItem, MontageFilterId } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { a11yState, Icon, PressableScale, Text, useTheme } from '@/ui';

import { filterName } from './studioText';

export interface FilterPickerProps {
  value: MontageFilterId;
  onChange: (id: MontageFilterId) => void;
  /** Photo du film qui sert d'exemple dans chaque vignette. */
  sample: MediaItem | undefined;
}

const SIZE = 76;

function Swatch({ id, uri }: { id: MontageFilterId; uri: string | null }) {
  const { colors } = useTheme();
  const filterId = `mfp${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const spec = montageFilter(id);
  if (!uri) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: colors.surfaceAlt }]}>
        <Icon name="color-palette-outline" size={24} tone="tertiary" />
        {spec.veil ? <View style={[StyleSheet.absoluteFill, { backgroundColor: spec.veil.color, opacity: spec.veil.opacity }]} /> : null}
      </View>
    );
  }
  return (
    <>
      <Image source={{ uri }} contentFit="cover" style={StyleSheet.absoluteFill} />
      {id !== 'none' ? (
        <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
          <Defs>
            <Filter id={filterId}>
              <FeColorMatrix type="matrix" values={matrixValues(spec.matrix)} />
            </Filter>
          </Defs>
          <SvgImage href={{ uri }} x={0} y={0} width={SIZE} height={SIZE} preserveAspectRatio="xMidYMid slice" filter={`url(#${filterId})`} />
        </Svg>
      ) : null}
    </>
  );
}

/** Filtres de couleur, chacun montré sur une vraie photo du film. */
export function FilterPicker({ value, onChange, sample }: FilterPickerProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();
  const uri = sample ? uriFor(previewFile(sample)) : null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2 }}>
      {MONTAGE_FILTERS.map((id) => {
        const selected = value === id;
        return (
          <PressableScale
            key={id}
            onPress={() => onChange(id)}
            haptic="selection"
            accessibilityRole="radio"
            accessibilityLabel={t('montage.studio.effects.filterA11y', { name: filterName(id) })}
            {...a11yState({ checked: selected })}
            testID={`montage-filter-${id}`}
            style={[styles.item, { gap: spacing.xs }]}>
            <View
              style={[
                styles.swatch,
                { borderRadius: radius.md, borderColor: selected ? colors.primary : 'transparent' },
              ]}>
              <View style={[styles.clip, { borderRadius: radius.md - 3 }]}>
                <Swatch id={id} uri={uri} />
              </View>
            </View>
            <Text variant="caption" weight={selected ? 'bold' : 'medium'} tone={selected ? 'primary' : 'secondary'} align="center">
              {filterName(id)}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  item: { alignItems: 'center', width: SIZE + 6 },
  swatch: { width: SIZE + 6, height: SIZE + 6, borderWidth: 3, padding: 0 },
  clip: { flex: 1, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
