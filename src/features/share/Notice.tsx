import { StyleSheet, View } from 'react-native';

import { Icon, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

export interface NoticeProps {
  icon: IconName;
  tone?: Tone;
  title?: string;
  /** Une phrase par ligne. */
  lines: readonly string[];
  testID?: string;
}

/** Encadré d'information (médias exclus, limite du carrousel…) : une icône et quelques phrases. */
export function Notice({ icon, tone = 'neutral', title, lines, testID }: NoticeProps) {
  const theme = useTheme();
  const { spacing, radius } = theme;
  const palette = tonePalette(theme, tone);

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      style={[styles.box, { backgroundColor: palette.soft, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm }]}>
      <Icon name={icon} size={20} color={palette.fg} />
      <View style={[styles.texts, { gap: 2 }]}>
        {title ? (
          <Text variant="subhead" weight="semibold">
            {title}
          </Text>
        ) : null}
        {lines.map((line) => (
          <Text key={line} variant="footnote" tone="secondary">
            {line}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'flex-start' },
  texts: { flex: 1 },
});
