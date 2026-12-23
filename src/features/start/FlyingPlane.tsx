import Svg, { Path } from 'react-native-svg';

import { brand } from '@/ui/brand';

/** L'avion en papier de la marque, nez vers la droite, cerné de Lagon : il se voit sur tous les fonds qu'il survole. */
export function FlyingPlane({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="-24 -24 48 48" accessible={false}>
      <Path d="M22 0 L-19 -15 L-10 0 L-19 15 Z" fill={brand.colors.sable} stroke={brand.colors.lagonDeep} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M22 0 L-10 0 L-19 15 Z" fill={brand.colors.soleil} />
      <Path d="M-10 0 L-13 9 L4 0 Z" fill={brand.colors.corail} />
    </Svg>
  );
}
