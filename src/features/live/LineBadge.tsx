import { StyleSheet, View } from 'react-native';

import type { LineLook } from '@/domain/liveTransit';
import { Text, type TextVariant } from '@/ui';

const SIZES: Record<'sm' | 'md' | 'lg', { height: number; width: number; radius: number; pad: number; text: TextVariant }> = {
  sm: { height: 26, width: 30, radius: 8, pad: 6, text: 'footnote' },
  md: { height: 34, width: 40, radius: 10, pad: 8, text: 'headline' },
  lg: { height: 44, width: 48, radius: 13, pad: 10, text: 'title2' },
};

/** Le numéro d'une ligne sur sa couleur, comme à l'avant du bus. La couleur est une donnée du réseau, pas un style. */
export function LineBadge({ line, size = 'md', faded = false }: { line: LineLook; size?: 'sm' | 'md' | 'lg'; faded?: boolean }) {
  const spec = SIZES[size];
  // Un nom long (« Bato 2 ») s'écrit plus petit.
  const variant = size === 'lg' && line.name.length > 3 ? 'headline' : spec.text;
  return (
    <View style={[styles.badge, { height: spec.height, minWidth: spec.width, borderRadius: spec.radius, paddingHorizontal: spec.pad, backgroundColor: line.color, opacity: faded ? 0.42 : 1 }]}>
      <Text variant={variant} weight="bold" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: line.textColor }}>
        {line.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ badge: { alignItems: 'center', justifyContent: 'center' } });
