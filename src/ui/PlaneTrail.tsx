import Svg, { Path } from 'react-native-svg';

import { brand } from './brand';

/** L'avion en papier et sa boucle en pointillés de l'illustration BagaGang (décor, ignoré par VoiceOver). */
export function PlaneTrail({ width = 150 }: { width?: number }) {
  return (
    <Svg width={width} height={width * 0.6} viewBox="0 0 150 90" accessible={false}>
      <Path
        d="M4 82 C34 84 58 74 66 56 C74 38 56 26 48 38 C40 51 62 64 84 52 C98 44 104 38 112 30"
        stroke={brand.colors.sable}
        strokeOpacity={0.55}
        strokeWidth={2.2}
        strokeDasharray="5 6"
        strokeLinecap="round"
        fill="none"
      />
      <Path d="M146 6 L108 20 L122 28 Z" fill={brand.colors.sable} />
      <Path d="M146 6 L122 28 L128 42 Z" fill={brand.colors.soleil} />
      <Path d="M122 28 L121 40 L125 34 Z" fill={brand.colors.corail} />
    </Svg>
  );
}
