import { Platform, type ScrollViewProps } from 'react-native';

/**
 * Faire glisser l'écran range le clavier. JAMAIS dans un navigateur : le téléphone y fait défiler la page tout seul
 * pour montrer le champ touché, et ce défilement suffisait à refermer le clavier avant la première lettre.
 */
export const KEYBOARD_DISMISS: ScrollViewProps['keyboardDismissMode'] = Platform.OS === 'ios' ? 'interactive' : Platform.OS === 'android' ? 'on-drag' : 'none';
