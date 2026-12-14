import { Platform, type ViewStyle } from 'react-native';

/**
 * Petits réglages pour la version navigateur (celle des tests automatiques). Sur iPhone et Android,
 * ils ne changent rien.
 */

/**
 * Découpe ce qui dépasse de la carte (un texte ou un autocollant posé à cheval sur le bord).
 *
 * Sur le web, `hidden` laisse encore le navigateur faire défiler le contenu caché (par exemple
 * quand la touche Tab atteint un calque à moitié sorti) et la carte paraît alors décalée.
 * `clip` l'interdit. Cette valeur CSS n'existe pas dans les types React Native, d'où la conversion.
 */
export const CARD_CLIP: ViewStyle =
  Platform.OS === 'web' ? ({ overflow: 'clip' } as unknown as ViewStyle) : { overflow: 'hidden' };

/**
 * À répandre sur un `Pressable` de la carte : « le doigt vient de se poser » doit être connu tout de
 * suite, pour savoir quel élément un glissement va déplacer. Le navigateur attend 50 ms par défaut
 * (un geste vif passait alors à côté) ; sur téléphone, c'est déjà immédiat. `delayPressIn` n'existe
 * que dans react-native-web, d'où l'objet sans type précis.
 */
export const PRESS_IN_AT_ONCE: object = Platform.OS === 'web' ? { delayPressIn: 0 } : {};
