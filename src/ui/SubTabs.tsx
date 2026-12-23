import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { a11yState } from './a11y';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { tonePalette, type Tone } from './tones';

export interface SubTabOption<T extends string> {
  value: T;
  label: string;
  /** Version au trait (`…-outline`) : l'onglet choisi affiche d'office la version pleine. */
  icon: IconName;
  /** Couleur de l'onglet (par défaut `primary`). */
  tone?: Tone;
  /** Petit nombre à côté du libellé ; rien à zéro. */
  badge?: number;
}

export interface SubTabsProps<T extends string> {
  options: readonly SubTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Décrit le groupe pour VoiceOver, ex. « Rubriques des transports ». */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** À partir de quatre onglets, l'icône passe au-dessus du libellé pour que tout tienne sur un iPhone. */
const STACK_FROM = 4;

/** « calendar-outline » devient « calendar » : toutes les icônes au trait d'Ionicons ont leur version pleine. */
const filled = (icon: IconName) => icon.replace(/-outline$/, '') as IconName;

/**
 * Sous-onglets d'un écran : de grosses pastilles colorées avec une icône. Elles se partagent la largeur,
 * et défilent si elles n'y tiennent pas (petit écran, texte agrandi).
 * Pour un réglage dans un formulaire, garder `SegmentedControl`.
 */
export function SubTabs<T extends string>({ options, value, onChange, accessibilityLabel, style, testID }: SubTabsProps<T>) {
  const { spacing } = useTheme();
  const [width, setWidth] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const positions = useRef(new Map<string, number>());

  const gap = spacing.sm;
  const count = Math.max(1, options.length);
  const share = width > 0 ? Math.floor((width - gap * (count - 1)) / count) : 0;

  // Si les onglets défilent, celui qui est choisi revient à l'écran, avec un bout du précédent.
  const reveal = (key: string, animated: boolean) => {
    const x = positions.current.get(key);
    if (x !== undefined) scroller.current?.scrollTo({ x: Math.max(0, x - spacing.xxl), animated });
  };

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={style}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        alwaysBounceHorizontal={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { gap }]}>
        {options.map((option) => (
          <SubTab
            key={option.value}
            option={option}
            selected={option.value === value}
            stacked={count >= STACK_FROM}
            minWidth={share}
            onLayoutX={(x) => {
              positions.current.set(option.value, x);
              if (option.value === value) reveal(option.value, false);
            }}
            onPress={() => {
              if (option.value === value) return;
              reveal(option.value, true);
              onChange(option.value);
            }}
          />
        ))}
      </ScrollView>
    </View>
  );
}

interface SubTabProps {
  option: SubTabOption<string>;
  selected: boolean;
  stacked: boolean;
  minWidth: number;
  onLayoutX: (x: number) => void;
  onPress: () => void;
}

function SubTab({ option, selected, stacked, minWidth, onLayoutX, onPress }: SubTabProps) {
  const theme = useTheme();
  const { radius, spacing } = theme;
  const palette = tonePalette(theme, option.tone ?? 'primary');
  const badge = option.badge ?? 0;

  // L'icône de l'onglet qu'on vient de choisir rebondit (rien au premier affichage, ni si l'iPhone réduit les animations).
  const reduced = useReducedMotion();
  const pop = useSharedValue(1);
  const wasSelected = useRef(selected);
  useEffect(() => {
    if (selected && !wasSelected.current && !reduced) {
      pop.set(0);
      pop.set(withSpring(1, { damping: 9, stiffness: 220, mass: 0.7 }));
    }
    wasSelected.current = selected;
  }, [pop, reduced, selected]);
  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.6 + 0.4 * pop.get() }, { rotate: `${(pop.get() - 1) * 24}deg` }],
  }));

  return (
    <PressableScale
      onPress={onPress}
      onLayout={(event) => onLayoutX(event.nativeEvent.layout.x)}
      haptic={selected ? undefined : 'selection'}
      scaleTo={0.93}
      accessibilityRole="tab"
      accessibilityLabel={badge > 0 ? `${option.label}, ${badge}` : option.label}
      {...a11yState({ selected })}
      style={[
        styles.tab,
        stacked ? styles.stacked : styles.row,
        {
          minWidth,
          borderRadius: radius.xl,
          paddingHorizontal: stacked ? spacing.xs : spacing.md,
          gap: stacked ? 2 : spacing.xs + 2,
          backgroundColor: selected ? palette.solid : palette.soft,
        },
      ]}>
      <Animated.View style={popStyle}>
        <Icon name={selected ? filled(option.icon) : option.icon} size={stacked ? 24 : 20} color={selected ? palette.onSolid : palette.fg} />
      </Animated.View>
      <Text
        variant={stacked ? 'footnote' : 'subhead'}
        weight={selected ? 'bold' : 'semibold'}
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={selected ? { color: palette.onSolid } : null}>
        {option.label}
      </Text>
      {badge > 0 ? (
        <View
          style={[
            styles.badge,
            stacked ? styles.badgeCorner : null,
            { borderRadius: radius.pill, backgroundColor: selected ? palette.onSolid : palette.solid },
          ]}>
          <Text variant="caption" weight="bold" maxFontSizeMultiplier={1.2} style={{ color: selected ? palette.solid : palette.onSolid }}>
            {badge > 99 ? '99+' : badge}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  tab: { flexGrow: 1, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', minHeight: 48 },
  stacked: { minHeight: 60, paddingVertical: 6 },
  badge: { minWidth: 20, height: 20, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  badgeCorner: { position: 'absolute', top: 4, right: 8 },
});
