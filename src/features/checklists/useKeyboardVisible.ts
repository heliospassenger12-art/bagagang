import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * `true` pendant que le clavier est ouvert. Sert à retirer la marge du bas de
 * l'iPhone sous la barre d'ajout quand elle est collée au clavier.
 */
export function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Pas de clavier à l'écran dans un navigateur d'ordinateur.
    if (Platform.OS === 'web') return undefined;
    // Sur iPhone, « will » prévient avant l'animation : la barre bouge en même temps que le clavier.
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () =>
      setVisible(true),
    );
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return visible;
}
