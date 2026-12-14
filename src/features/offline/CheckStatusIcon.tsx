import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Icon, motion, useTheme } from '@/ui';

export interface CheckStatusIconProps {
  /** Contrôle en cours : l'icône tourne. */
  busy: boolean;
  /** Résultat du dernier contrôle : `true` tout est là, `false` des fichiers manquent. */
  complete: boolean;
  size?: number;
}

/**
 * Pastille d'état du contrôle hors ligne : flèches qui tournent pendant la vérification, puis
 * coche verte (ou point d'attention) avec un léger rebond. Sans animation si le téléphone
 * demande de réduire les mouvements.
 */
export function CheckStatusIcon({ busy, complete, size = 56 }: CheckStatusIconProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (reduced) return undefined;
    if (busy) {
      rotation.set(0);
      rotation.set(withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false));
    } else {
      cancelAnimation(rotation);
      rotation.set(0);
      scale.set(
        withSequence(
          withTiming(1.12, { duration: motion.fast, easing: motion.easeOut }),
          withTiming(1, { duration: motion.base, easing: motion.easeOut }),
        ),
      );
    }
    return () => cancelAnimation(rotation);
  }, [busy, reduced, rotation, scale]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }, { scale: scale.get() }],
  }));

  const background = busy ? colors.primarySoft : complete ? colors.successSoft : colors.warningSoft;
  return (
    <Animated.View
      // Décoratif : le texte voisin dit déjà l'état.
      aria-hidden
      importantForAccessibility="no"
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
        animated,
      ]}>
      <Icon
        name={busy ? 'sync-outline' : complete ? 'cloud-done-outline' : 'alert-circle-outline'}
        size={Math.round(size * 0.5)}
        tone={busy ? 'primary' : complete ? 'success' : 'warning'}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
