import { StyleSheet, View } from 'react-native';

import { Text, useTheme } from '@/ui';

export interface SystemMessageProps {
  text: string;
}

/** Message d'information de l'app (« Léa a rejoint le voyage ») : centré et discret, sans bulle. */
export function SystemMessage({ text }: SystemMessageProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { paddingVertical: spacing.sm, paddingHorizontal: spacing.xl }]} testID="chat-system-message">
      <Text variant="caption" tone="tertiary" align="center">
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center' },
});
