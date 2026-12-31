import { StyleSheet, View } from 'react-native';

import { Icon, Text, useTheme } from '@/ui';

/** « Personne ne voit où vous êtes », ou qui le voit et jusqu'à quand : un œil fermé, ou ouvert et de couleur. */
export function SeenByLine({ text, seen }: { text: string; seen: boolean }) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { gap: spacing.sm }]} accessible accessibilityLabel={text} testID="position-seen-by">
      <Icon name={seen ? 'eye' : 'eye-off-outline'} size={18} tone={seen ? 'accent' : 'secondary'} />
      <Text variant="footnote" weight="medium" tone={seen ? 'default' : 'secondary'} style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' }, text: { flex: 1, minWidth: 0 } });
