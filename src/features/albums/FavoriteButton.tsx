import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, Icon, useTheme } from '@/ui';

export interface FavoriteButtonProps {
  /** Le média est dans MES favoris. */
  active: boolean;
  onPress: () => void;
  testID?: string;
}

/** Cœur de la visionneuse : petit rebond et vibration quand on ajoute ou retire un favori. */
export function FavoriteButton({ active, onPress, testID }: FavoriteButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const press = () => {
    // Vibration plus marquée à l'ajout qu'au retrait.
    if (active) haptics.light();
    else haptics.medium();
    scale.set(withSequence(withTiming(1.3, { duration: 110 }), withSpring(1, { damping: 9, stiffness: 220 })));
    onPress();
  };

  return (
    <Pressable
      onPress={press}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={active ? t('albums.viewer.favoriteRemove') : t('albums.viewer.favoriteAdd')}
      {...a11yState({ selected: active })}
      testID={testID}
      style={styles.button}>
      <Animated.View style={animatedStyle}>
        <Icon name={active ? 'heart' : 'heart-outline'} size={28} color={active ? colors.accent : colors.onMedia} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
