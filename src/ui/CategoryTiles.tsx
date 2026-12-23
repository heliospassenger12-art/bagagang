import { useRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, type ScrollViewInstance } from 'react-native';

import { a11yState } from './a11y';
import type { IconName } from './Icon';
import { PopIcon } from './PopIcon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { tonePalette, type Tone } from './tones';

export interface CategoryTileOption<T extends string> {
  value: T;
  label: string;
  /** Version au trait (`…-outline`) : la tuile choisie affiche d'office la version pleine. Facultative (ex. langues). */
  icon?: IconName;
  /** Couleur de la tuile (par défaut `primary`). */
  tone?: Tone;
  /** Nombre d'éléments, écrit en gris après le libellé ; rien à zéro. */
  count?: number;
  /** Par défaut : le libellé, suivi du nombre. */
  accessibilityLabel?: string;
  testID?: string;
}

export interface CategoryTilesProps<T extends string> {
  options: readonly CategoryTileOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Décrit le groupe pour VoiceOver, ex. « Thèmes ». */
  accessibilityLabel: string;
  /**
   * Choix en couleur douce plutôt que pleine : pour une rangée qui en surplombe une autre (étape du voyage,
   * programme de qui). Une seule rangée par écran porte la couleur pleine.
   */
  quiet?: boolean;
  /** Une action en bout de rangée (ex. « Sous-groupes ») : un `CategoryTile` sans `selected`. */
  trailing?: ReactNode;
  testID?: string;
}

const MAX_FONT_SCALE = 1.3;

/**
 * Choix d'une catégorie parmi beaucoup : UNE rangée de pastilles sobres qui défile, de bord à bord. Fond
 * neutre, seule l'icône porte la couleur ; la pastille choisie passe en couleur pleine. Volontairement plus
 * discret que `SubTabs`, placé juste au-dessus : deux barres très colorées se feraient concurrence.
 */
export function CategoryTiles<T extends string>({ options, value, onChange, accessibilityLabel, quiet, trailing, testID }: CategoryTilesProps<T>) {
  const { spacing } = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const viewport = useRef(0);
  const chosen = useRef<{ x: number; width: number } | null>(null);
  const touched = useRef(false);

  // À l'ouverture, une pastille déjà choisie mais hors de l'écran (étape du jour, filtre demandé) y est ramenée,
  // tant que personne n'a touché la rangée (les largeurs bougent pendant les premiers calculs).
  const reveal = () => {
    if (touched.current || !chosen.current || viewport.current <= 0) return;
    const { x, width } = chosen.current;
    if (x + width > viewport.current) scroller.current?.scrollTo({ x: Math.max(0, x - spacing.xxl), animated: false });
  };

  return (
    <ScrollView
      ref={scroller}
      onLayout={(event) => {
        viewport.current = event.nativeEvent.layout.width;
        reveal();
      }}
      onContentSizeChange={reveal}
      onScrollBeginDrag={() => {
        touched.current = true;
      }}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityLabel={accessibilityLabel}
      style={[styles.row, { marginHorizontal: -spacing.lg }]}
      contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.sm }]}
      testID={testID}>
      {options.map((option) => (
        <CategoryTile
          key={option.value}
          {...option}
          quiet={quiet}
          selected={option.value === value}
          onPress={() => {
            touched.current = true;
            if (option.value !== value) onChange(option.value);
          }}
          onLayoutSpan={(x, width) => {
            if (option.value !== value) return;
            chosen.current = { x, width };
            reveal();
          }}
        />
      ))}
      {trailing}
    </ScrollView>
  );
}

export interface CategoryTileProps extends Omit<CategoryTileOption<string>, 'value'> {
  /** Absent : la pastille lance une action, elle n'est pas un choix. */
  selected?: boolean;
  quiet?: boolean;
  onPress: () => void;
  onLayoutSpan?: (x: number, width: number) => void;
}

/** Une pastille seule, pour une rangée au défilement particulier (jours de l'itinéraire) ou une action en bout de rangée. */
export function CategoryTile({ label, icon, tone = 'primary', count = 0, accessibilityLabel, testID, selected, quiet = false, onPress, onLayoutSpan }: CategoryTileProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const palette = tonePalette(theme, tone);
  const lagoon = tonePalette(theme, 'primary');
  const chosen = quiet
    ? { background: lagoon.soft, border: lagoon.fg, content: lagoon.fg }
    : { background: lagoon.solid, border: lagoon.solid, content: lagoon.onSolid };
  return (
    <PressableScale
      onPress={onPress}
      onLayout={onLayoutSpan ? (event) => onLayoutSpan(event.nativeEvent.layout.x, event.nativeEvent.layout.width) : undefined}
      haptic={selected ? undefined : 'selection'}
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (count > 0 ? `${label}, ${count}` : label)}
      {...a11yState({ selected })}
      style={[
        styles.tile,
        {
          borderRadius: radius.pill,
          paddingHorizontal: spacing.md,
          gap: spacing.xs,
          backgroundColor: selected ? chosen.background : colors.surface,
          borderColor: selected ? chosen.border : colors.border,
        },
      ]}
      testID={testID}>
      {icon ? <PopIcon name={icon} selected={!!selected} size={20} color={selected ? chosen.content : palette.fg} /> : null}
      <Text
        variant="subhead"
        weight={selected ? 'bold' : 'medium'}
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={selected ? { color: chosen.content } : null}>
        {label}
      </Text>
      {count > 0 ? (
        <Text variant="footnote" weight="semibold" tone="secondary" maxFontSizeMultiplier={MAX_FONT_SCALE} style={selected ? { color: chosen.content } : null}>
          {count}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  // Jamais plus haute que ses pastilles, même dans une page qui remplit l'écran.
  row: { flexGrow: 0, flexShrink: 0 },
  content: { alignItems: 'center' },
  tile: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth * 2 },
});
