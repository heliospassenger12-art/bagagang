import { Platform, View, type Insets } from 'react-native';

/**
 * Agrandit la zone à toucher d'un petit bouton sur le SITE, où `hitSlop` ne fait rien : un calque invisible déborde du bouton et lui
 * renvoie le toucher. Sur téléphone, `hitSlop` suffit et rien n'est posé. À mettre en premier enfant.
 */
export function HitZone({ slop }: { slop?: number | null | Insets }) {
  if (Platform.OS !== 'web' || !slop) return null;
  const { top = 0, right = 0, bottom = 0, left = 0 } = typeof slop === 'number' ? { top: slop, right: slop, bottom: slop, left: slop } : slop;
  // Un point de plus : le calque part de l'intérieur de la bordure.
  return <View aria-hidden style={{ position: 'absolute', top: -top - 1, right: -right - 1, bottom: -bottom - 1, left: -left - 1 }} />;
}
