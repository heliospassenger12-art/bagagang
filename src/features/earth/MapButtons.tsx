import { StyleSheet, View } from 'react-native';

import { elevation, IconButton, useTheme, type IconName, type TextTone } from '@/ui';

export interface MapButton {
  icon: IconName;
  /** Lu par VoiceOver. */
  label: string;
  onPress: () => void;
  tone?: TextTone;
  testID?: string;
}

/** Boutons ronds posés sur une carte, empilés dans une capsule. */
export function MapButtons({ buttons }: { buttons: readonly MapButton[] }) {
  const theme = useTheme();
  if (buttons.length === 0) return null;
  return (
    <View style={[styles.capsule, elevation(theme, 'md'), { backgroundColor: theme.colors.surface }]}>
      {buttons.map(({ icon, label, onPress, tone, testID }) => (
        <IconButton key={icon} icon={icon} onPress={onPress} accessibilityLabel={label} tone={tone} testID={testID} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ capsule: { borderRadius: 22, padding: 2 } });
