import { StyleSheet, View } from 'react-native';

import { Icon, PressableScale, Text, type IconName } from '@/ui';
import { brand } from '@/ui/brand';

/** Bouton rond posé sur une affiche ; `count` : un petit nombre à côté de l'icône. */
export function GlassButton({ icon, label, count, onPress, testID }: { icon: IconName; label: string; count?: number; onPress: () => void; testID?: string }) {
  return (
    <PressableScale onPress={onPress} haptic="selection" accessibilityRole="button" accessibilityLabel={label} style={styles.zone} testID={testID}>
      <View style={styles.glass}>
        <Icon name={icon} size={22} color={brand.colors.nuit} />
        {count ? (
          <Text variant="callout" weight="bold" maxFontSizeMultiplier={1.2} style={{ color: brand.colors.nuit }}>
            {count}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  zone: { minWidth: 46, minHeight: 46, justifyContent: 'center' },
  glass: { minWidth: 46, height: 46, borderRadius: 23, paddingHorizontal: 12, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: `${brand.colors.sable}E0` },
});
