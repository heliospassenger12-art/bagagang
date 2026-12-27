import { Image, View } from 'react-native';

import { brand } from '@/ui/brand';

import { LOOKS } from './envieLook';

const FAN = [
  { key: 'cartes-postales', x: -0.62, turn: -11 },
  { key: 'grand-nord', x: 0.62, turn: 11 },
  { key: 'mer', x: 0, turn: -2 },
] as const;

/** Trois affiches en éventail : « Où partir ? » en un coup d'œil. */
export function PosterFan({ size }: { size: number }) {
  return (
    <View style={{ width: size * 2.2, height: size * 1.2, alignItems: 'center', justifyContent: 'center' }} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {FAN.map(({ key, x, turn }) => (
        <Image
          key={key}
          source={LOOKS[key].mini}
          fadeDuration={0}
          style={{ position: 'absolute', width: size, height: size, borderRadius: size * 0.16, borderWidth: size * 0.045, borderColor: brand.colors.sable, transform: [{ translateX: x * size }, { translateY: Math.abs(x) * size * 0.12 }, { rotate: `${turn}deg` }] }}
        />
      ))}
    </View>
  );
}
