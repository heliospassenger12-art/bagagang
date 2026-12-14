import { StyleSheet, View } from 'react-native';

import { Text, useTheme } from '@/ui';

export interface StatTileProps {
  label: string;
  value: string;
  caption?: string;
  testID?: string;
}

/** Petit chiffre-clé (« Par personne : 312 € ») posé dans une carte. */
export function StatTile({ label, value, caption, testID }: StatTileProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={caption ? `${label} : ${value}, ${caption}` : `${label} : ${value}`}
      style={[styles.tile, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, gap: 2 }]}
      testID={testID}>
      <Text variant="caption" tone="secondary" numberOfLines={1}>
        {label}
      </Text>
      <Text variant="headline" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
      {caption ? (
        <Text variant="caption" tone="tertiary" numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, minWidth: 0 },
});
