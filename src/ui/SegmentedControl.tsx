import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { haptics } from '@/services/haptics';

import { a11yState } from './a11y';
import { HitZone } from './HitZone';
import { Icon, type IconName } from './Icon';
import { motion } from './motion';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Décrit le groupe pour VoiceOver, ex. « Type de liste ». */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const PADDING = 3;

/** Choix exclusif entre 2 à 4 options, comme le contrôle segmenté d'iOS. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  style,
  testID,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const [width, setWidth] = useState(0);

  const count = Math.max(1, options.length);
  const segmentWidth = width > 0 ? (width - PADDING * 2) / count : 0;
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  // La pastille glisse vers l'option choisie.
  const offset = useSharedValue(selectedIndex * segmentWidth);
  const placed = useRef(false);
  useEffect(() => {
    if (segmentWidth <= 0) return;
    const target = selectedIndex * segmentWidth;
    if (!placed.current) {
      // Premier affichage : la pastille se pose directement au bon endroit, sans glisser depuis la gauche.
      placed.current = true;
      offset.set(target);
      return;
    }
    offset.set(withTiming(target, { duration: motion.base, easing: motion.easeOut }));
  }, [offset, selectedIndex, segmentWidth]);
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const select = (next: T) => {
    if (next === value) return;
    haptics.selection();
    onChange(next);
  };

  return (
    <View
      onLayout={onLayout}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={[styles.track, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }, style]}>
      {segmentWidth > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            theme.shadow.sm,
            {
              width: segmentWidth,
              borderRadius: radius.md - 2,
              // En sombre, la pastille doit être plus claire que la piste pour se détacher.
              backgroundColor: theme.dark ? colors.border : colors.surface,
            },
            thumbStyle,
          ]}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => select(option.value)}
            // Le segment fait 38 pt de haut : la zone tactile est étendue à 44 pt.
            hitSlop={{ top: PADDING, bottom: PADDING }}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            {...a11yState({ checked: selected })}
            style={[styles.segment, { gap: spacing.xs + 2 }]}>
            <HitZone slop={{ top: PADDING, bottom: PADDING }} />
            {option.icon ? <Icon name={option.icon} size={16} tone={selected ? 'default' : 'secondary'} /> : null}
            <Text
              variant="subhead"
              weight={selected ? 'semibold' : 'medium'}
              tone={selected ? 'default' : 'secondary'}
              numberOfLines={1}
              maxFontSizeMultiplier={1.4}
              style={styles.label}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', minHeight: 44, padding: PADDING },
  thumb: { position: 'absolute', top: PADDING, bottom: PADDING, left: PADDING },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  label: { flexShrink: 1 },
});
