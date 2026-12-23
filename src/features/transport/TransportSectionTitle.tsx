import { StyleSheet, View } from 'react-native';

import { Icon, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

export interface TransportSectionTitleProps {
  icon: IconName;
  title: string;
  tone: Tone;
}

/** Petit titre au-dessus d'une liste de transports : icône colorée + nom de la famille. */
export function TransportSectionTitle({ icon, title, tone }: TransportSectionTitleProps) {
  const theme = useTheme();
  const { spacing } = theme;
  return (
    <View style={[styles.row, { gap: spacing.sm, paddingHorizontal: spacing.xs }]}>
      <Icon name={icon} size={16} color={tonePalette(theme, tone).fg} />
      <Text variant="subhead" weight="semibold" tone="secondary" style={styles.flex} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
