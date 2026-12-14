import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { Text, useTheme } from '@/ui';

export interface TileRowProps {
  /** Petit titre au-dessus de la rangée. */
  label?: string;
  children: ReactNode;
  testID?: string;
}

/** Rangée de tuiles que l'on fait défiler de gauche à droite (modèles, cadres, filtres…). */
export function TileRow({ label, children, testID }: TileRowProps) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: 2 }}>
      {label ? (
        <Text variant="caption" tone="secondary">
          {label}
        </Text>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.md, alignItems: 'flex-start' }}
        testID={testID}>
        {children}
      </ScrollView>
    </View>
  );
}
