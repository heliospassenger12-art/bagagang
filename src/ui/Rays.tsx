import { useId } from 'react';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';

const COUNT = 14;

/** Rayons de lumière en éventail, qui s'éteignent vers le bord. Un dessin fixe : c'est son cadre que l'on fait tourner. */
export function Rays({ size, color, strength = 0.5 }: { size: number; color: string; strength?: number }) {
  // Un nom à soi : deux dessins sur la même page web ne se mélangent pas.
  const id = `rays${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const r = size / 2;
  const wedge = (index: number) => {
    // Un rayon sur deux est plus fin : l'éventail a l'air dessiné à la main.
    const half = (Math.PI / COUNT) * (index % 2 ? 0.34 : 0.58);
    const angle = (index * 2 * Math.PI) / COUNT;
    const [x1, y1, x2, y2] = [Math.cos(angle - half), Math.sin(angle - half), Math.cos(angle + half), Math.sin(angle + half)].map((v) => (r + v * r).toFixed(1));
    return `M${r} ${r}L${x1} ${y1}L${x2} ${y2}Z`;
  };
  return (
    <Svg width={size} height={size} accessible={false}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={strength} />
          <Stop offset="0.45" stopColor={color} stopOpacity={strength * 0.55} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={Array.from({ length: COUNT }, (_, index) => wedge(index)).join('')} fill={`url(#${id})`} />
    </Svg>
  );
}
