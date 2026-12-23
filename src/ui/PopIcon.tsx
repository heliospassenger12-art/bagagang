import { useEffect, useRef } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, type IconName } from './Icon';

export interface PopIconProps {
  /** Version au trait (`…-outline`) : choisie, l'icône passe d'office à la version pleine. */
  name: IconName;
  selected: boolean;
  size: number;
  color: string;
}

/** « calendar-outline » devient « calendar » : toutes les icônes au trait d'Ionicons ont leur version pleine. */
const filled = (icon: IconName) => icon.replace(/-outline$/, '') as IconName;

/**
 * Icône d'un choix (sous-onglet, tuile de catégorie) : elle se remplit et rebondit quand on vient de la choisir
 * (rien au premier affichage, ni si l'iPhone réduit les animations).
 */
export function PopIcon({ name, selected, size, color }: PopIconProps) {
  const reduced = useReducedMotion();
  const pop = useSharedValue(1);
  const wasSelected = useRef(selected);
  useEffect(() => {
    if (selected && !wasSelected.current && !reduced) {
      pop.set(0);
      pop.set(withSpring(1, { damping: 9, stiffness: 220, mass: 0.7 }));
    }
    wasSelected.current = selected;
  }, [pop, reduced, selected]);
  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.6 + 0.4 * pop.get() }, { rotate: `${(pop.get() - 1) * 24}deg` }],
  }));

  return (
    <Animated.View style={popStyle}>
      <Icon name={selected ? filled(name) : name} size={size} color={color} />
    </Animated.View>
  );
}
