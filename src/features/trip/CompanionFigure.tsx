import Svg, { Circle, Ellipse, G } from 'react-native-svg';

import { brand } from '@/ui/brand';

const P = brand.people;

/** « Autre » animal : une patte, on ne devine pas à quoi il ressemble (grille de 60 × 60). */
export function PawFigure({ width }: { width: number }) {
  return (
    <Svg width={width} height={width} viewBox="0 0 60 60">
      <Circle cx={30} cy={32} r={25} fill={P.straw} />
      <G fill={P.tealDark}>
        <Ellipse cx={30} cy={40} rx={9} ry={7.5} />
        <Ellipse cx={17.5} cy={31} rx={4} ry={5} />
        <Ellipse cx={25.5} cy={23} rx={4} ry={5.2} />
        <Ellipse cx={34.5} cy={23} rx={4} ry={5.2} />
        <Ellipse cx={42.5} cy={31} rx={4} ry={5} />
      </G>
    </Svg>
  );
}
