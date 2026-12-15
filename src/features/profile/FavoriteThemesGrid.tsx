import { StyleSheet, View } from 'react-native';

import { INTEREST_THEMES } from '@/domain/interests';
import type { InterestTheme } from '@/domain/types';
import { ThemeTile } from '@/features/discover/ThemeTile';
import { useTheme } from '@/ui';

export interface FavoriteThemesGridProps {
  selected: readonly InterestTheme[];
  onToggle: (theme: InterestTheme) => void;
}

/** Grille des thèmes (musées, street food, plages…) à cocher : goûts par défaut de la fiche. */
export function FavoriteThemesGrid({ selected, onToggle }: FavoriteThemesGridProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.grid, { gap: spacing.sm }]} testID="profile-themes">
      {INTEREST_THEMES.map((theme) => (
        <ThemeTile key={theme} theme={theme} selected={selected.includes(theme)} onToggle={() => onToggle(theme)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
