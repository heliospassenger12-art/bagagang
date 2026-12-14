import { StyleSheet, View } from 'react-native';

import { Text, useTheme } from '@/ui';

export interface MapBubbleProps {
  number: number;
  /** Arrivée d'un transport : pastille en creux. */
  hollow?: boolean;
  selected?: boolean;
  size?: number;
}

/** Pastille numérotée d'une étape (sur la carte du téléphone et dans la liste des étapes). */
export function MapBubble({ number, hollow = false, selected = false, size = 30 }: MapBubbleProps) {
  const { colors } = useTheme();
  const ink = selected ? colors.accent : colors.primary;
  return (
    <View
      style={[
        styles.bubble,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: hollow ? colors.surface : ink,
          borderColor: hollow ? ink : colors.surface,
        },
      ]}>
      <Text
        variant="footnote"
        weight="bold"
        maxFontSizeMultiplier={1.2}
        style={{ color: hollow ? ink : selected ? colors.onAccent : colors.onPrimary }}>
        {number}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
