import { StyleSheet, View } from 'react-native';

import type { LineLook } from '@/domain/liveTransit';
import { Icon, Text, type TextVariant } from '@/ui';

import { KIND_ICONS } from './liveDisplay';

type BadgeSize = 'xs' | 'sm' | 'md' | 'lg';
const SIZES: Record<BadgeSize, { height: number; width: number; radius: number; pad: number; text: TextVariant; icon: number }> = {
  xs: { height: 18, width: 18, radius: 6, pad: 4, text: 'caption', icon: 11 },
  sm: { height: 26, width: 30, radius: 8, pad: 6, text: 'footnote', icon: 15 },
  md: { height: 34, width: 40, radius: 10, pad: 8, text: 'headline', icon: 20 },
  lg: { height: 44, width: 48, radius: 13, pad: 10, text: 'title2', icon: 25 },
};

/** Un nom long s'écrit plus petit : « Bato 2 », « Hammersmith & City ». */
function textOf(name: string, size: BadgeSize): TextVariant {
  if (name.length > 8) return size === 'lg' ? 'footnote' : 'caption';
  return size === 'lg' && name.length > 3 ? 'headline' : SIZES[size].text;
}

/**
 * Le numéro d'une ligne sur sa couleur, comme à l'avant du bus ; une ligne sans numéro montre son véhicule.
 * La couleur est une donnée du réseau, pas un style.
 */
export function LineBadge({ line, size = 'md', faded = false }: { line: LineLook; size?: BadgeSize; faded?: boolean }) {
  const spec = SIZES[size];
  return (
    <View style={[styles.badge, { height: spec.height, minWidth: spec.width, borderRadius: spec.radius, paddingHorizontal: spec.pad, backgroundColor: line.color, opacity: faded ? 0.42 : 1 }]}>
      {line.name ? (
        <Text variant={textOf(line.name, size)} weight="bold" numberOfLines={1} maxFontSizeMultiplier={size === 'xs' ? 1 : 1.2} style={{ color: line.textColor }}>
          {line.name}
        </Text>
      ) : (
        <Icon name={KIND_ICONS[line.kind]} size={spec.icon} color={line.textColor} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ badge: { alignItems: 'center', justifyContent: 'center' } });
