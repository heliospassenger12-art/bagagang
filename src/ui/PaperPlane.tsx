import Svg, { Path } from 'react-native-svg';

import { brand } from './brand';

/** L'avion en papier BagaGang, seul (décor, ignoré par VoiceOver). `color` : aile du haut, à choisir selon le fond. */
export function PaperPlane({ size = 26, color = brand.colors.lagon }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={(size / 42) * 40} viewBox="106 4 42 40" accessible={false}>
      <Path d="M146 6 L108 20 L122 28 Z" fill={color} />
      <Path d="M146 6 L122 28 L128 42 Z" fill={brand.colors.soleil} />
      <Path d="M122 28 L121 40 L125 34 Z" fill={brand.colors.corail} />
    </Svg>
  );
}
