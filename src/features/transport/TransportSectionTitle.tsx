import { StyleSheet, View } from 'react-native';

import { Icon, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

export interface TransportSectionTitleProps {
  icon: IconName;
  title: string;
  tone: Tone;
  /** Nombre d'options de la section (affiché après le titre). */
  count?: number;
}

/** Titre de section de l'écran des transports : pastille colorée + titre (+ nombre d'options). */
export function TransportSectionTitle({ icon, title, tone, count }: TransportSectionTitleProps) {
  const theme = useTheme();
  const { spacing, radius } = theme;
  const palette = tonePalette(theme, tone);
  return (
    <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.sm }]}>
      <View style={[styles.icon, { backgroundColor: palette.soft, borderRadius: radius.sm }]}>
        <Icon name={icon} size={18} color={palette.fg} />
      </View>
      <Text variant="headline" style={styles.flex} accessibilityRole="header">
        {count ? `${title} · ${count}` : title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  icon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
});
