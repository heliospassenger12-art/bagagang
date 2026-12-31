import { StyleSheet, View } from 'react-native';

import { pairs } from '@/domain/pairs';
import { roundColor, useTheme } from '@/ui';

import { PlaceTile, type PlaceTileProps } from './PlaceTile';

export type PlaceTileItem = Omit<PlaceTileProps, 'colors' | 'big'> & { key: string };

export interface PlaceTilesProps {
  items: readonly PlaceTileItem[];
  /** Le premier prend toute la largeur. */
  hero?: boolean;
  /** Rang de la première couleur : pour ne pas commencer par celle du haut de page. */
  start?: number;
}

/** Les lieux d'une liste, deux par ligne, chacun dans sa couleur (deux voisins ne se ressemblent jamais). */
export function PlaceTiles({ items, hero = false, start = 0 }: PlaceTilesProps) {
  const { spacing } = useTheme();
  const tile = ({ key, ...item }: PlaceTileItem, index: number, big = false) => <PlaceTile key={key} {...item} colors={roundColor(index + start)} big={big} />;
  const lead = hero && items[0] ? 1 : 0;
  return (
    <View style={{ gap: spacing.md }}>
      {lead ? tile(items[0]!, 0, true) : null}
      {pairs(items.slice(lead)).map(([left, right], row) => {
        const index = lead + row * 2;
        // Seule sur sa ligne : elle la prend entière, plutôt qu'un trou.
        if (!right) return tile(left, index, true);
        return (
          <View key={left.key} style={[styles.row, { gap: spacing.md }]}>
            {tile(left, index)}
            {tile(right, index + 1)}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row' } });
