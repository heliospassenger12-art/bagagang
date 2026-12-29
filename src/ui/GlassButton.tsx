import { StyleSheet, View } from 'react-native';

import { brand } from './brand';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface GlassButtonProps {
  icon: IconName;
  /** Lu par VoiceOver, et écrit à côté de l'icône si `titled`. */
  label: string;
  titled?: boolean;
  /** Un petit nombre à côté de l'icône. */
  count?: number;
  onPress: () => void;
  testID?: string;
}

/** Bouton rond posé sur une image : lisible sur toutes les couleurs. */
export function GlassButton({ icon, label, titled = false, count, onPress, testID }: GlassButtonProps) {
  const text = titled ? label : count ? String(count) : null;
  return (
    <PressableScale onPress={onPress} haptic="selection" accessibilityRole="button" accessibilityLabel={label} style={styles.zone} testID={testID}>
      <View style={[styles.glass, titled && styles.wide]}>
        <Icon name={icon} size={titled ? 20 : 22} color={brand.colors.nuit} />
        {text ? (
          <Text variant="callout" weight="bold" maxFontSizeMultiplier={1.2} style={styles.ink}>
            {text}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  zone: { minWidth: 46, minHeight: 46, justifyContent: 'center' },
  glass: { minWidth: 46, height: 46, borderRadius: 23, paddingHorizontal: 12, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: `${brand.colors.sable}E0` },
  wide: { paddingHorizontal: 16, backgroundColor: brand.colors.sable },
  ink: { color: brand.colors.nuit },
});
