import { useId } from 'react';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { raysPath } from '@/domain/tripBook';

/** Rayons de lumière en éventail, qui s'éteignent vers le bord. Un dessin fixe : c'est son cadre que l'on fait tourner. */
export function Rays({ size, color, strength = 0.5 }: { size: number; color: string; strength?: number }) {
  // Un nom à soi : deux dessins sur la même page web ne se mélangent pas.
  const id = `rays${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={size} height={size} accessible={false}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={strength} />
          <Stop offset="0.45" stopColor={color} stopOpacity={strength * 0.55} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={raysPath(size)} fill={`url(#${id})`} />
    </Svg>
  );
}
