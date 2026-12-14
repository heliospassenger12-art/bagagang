import { StyleSheet, View } from 'react-native';

import { Text } from '@/ui';

export interface OfflineStatProps {
  /** Chiffre mis en avant, ex. « 42 » ou « 12,4 Mo ». */
  value: string;
  /** Ce que le chiffre compte, ex. « éléments ». */
  label: string;
}

/** Un chiffre du résumé hors ligne, avec son libellé dessous. */
export function OfflineStat({ value, label }: OfflineStatProps) {
  return (
    <View style={styles.base}>
      <Text variant="title2" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
      <Text variant="caption" tone="secondary" align="center" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1, alignItems: 'center' },
});
