import { StyleSheet, View } from 'react-native';

import { a11yState, elevation, Icon, iconColors, PressableScale, solid, Text, useTheme, type IconName } from '@/ui';

export interface KindPillProps {
  label: string;
  icon: IconName;
  selected: boolean;
  /** La couleur de la famille : la pastille choisie s'en remplit. */
  colors: { fill: string; ink: string };
  onPress: () => void;
  accessibilityLabel?: string;
  testID: string;
}

/** Un genre de lieu (« Musée ») : son icône dans un rond de couleur ; choisi, la pastille prend la couleur de la page. */
export function KindPill({ label, icon, selected, colors: family, onPress, accessibilityLabel = label, testID }: KindPillProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const round = iconColors(icon);
  return (
    <PressableScale
      haptic="selection"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...a11yState({ selected })}
      style={[elevation(theme, 'sm'), styles.pill, { backgroundColor: selected ? family.fill : colors.surface, borderRadius: radius.pill, gap: spacing.sm }]}
      testID={testID}>
      <View style={[styles.round, { backgroundColor: selected ? family.ink : round.fill }]}>
        <Icon name={solid(icon)} size={17} color={selected ? family.fill : round.ink} />
      </View>
      <Text variant="subhead" weight="semibold" maxFontSizeMultiplier={1.3} style={selected ? { color: family.ink } : null}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: 46, flexDirection: 'row', alignItems: 'center', paddingLeft: 7, paddingRight: 16 },
  round: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
