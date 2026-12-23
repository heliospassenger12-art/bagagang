import type { InterestTheme } from '@/domain/types';
import { ThemePicker } from '@/features/discover/ThemePicker';

export interface FavoriteThemesGridProps {
  selected: readonly InterestTheme[];
  onToggle: (theme: InterestTheme) => void;
}

/** Thèmes de la fiche (goûts par défaut), rangés par catégories. Les événements se choisissent dans chaque voyage. */
export function FavoriteThemesGrid({ selected, onToggle }: FavoriteThemesGridProps) {
  return <ThemePicker themes={selected} onToggle={onToggle} testID="profile-themes" />;
}
