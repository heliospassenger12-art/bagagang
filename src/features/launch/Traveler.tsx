import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { brand } from '@/ui/brand';

const P = brand.people;

/** Les quatre voyageurs de l'illustration d'accueil, redessinés simplement pour pouvoir les animer. */
export type TravelerId = 'curly' | 'hat' | 'beard' | 'bun';

export const TRAVELER_WIDTH = 60;
export const TRAVELER_HEIGHT = 140;

interface Look {
  skin: string;
  top: string;
  bottom: string;
  /** Short (jambes visibles) ou pantalon. */
  shorts: boolean;
  shoes: string;
  backpack: string;
  /** Sac à dos à gauche ou à droite du corps. */
  packSide: 'left' | 'right';
}

const LOOKS: Record<TravelerId, Look> = {
  curly: { skin: P.skinLight, top: P.teal, bottom: P.khaki, shorts: true, shoes: P.orange, backpack: P.orange, packSide: 'left' },
  hat: { skin: P.skinMedium, top: P.orange, bottom: P.teal, shorts: false, shoes: P.orange, backpack: P.tealDark, packSide: 'left' },
  beard: { skin: P.skinDark, top: P.cream, bottom: P.navy, shorts: false, shoes: P.teal, backpack: P.tealDark, packSide: 'right' },
  bun: { skin: P.skinLight, top: P.orange, bottom: P.khaki, shorts: true, shoes: P.navy, backpack: P.teal, packSide: 'right' },
};

interface TravelerProps {
  id: TravelerId;
  width: number;
}

/** Un voyageur debout, de face, dessiné sur une grille de 60 × 140. */
export function Traveler({ id, width }: TravelerProps) {
  const look = LOOKS[id];
  const height = (width / TRAVELER_WIDTH) * TRAVELER_HEIGHT;
  const packX = look.packSide === 'left' ? 5 : 41;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${TRAVELER_WIDTH} ${TRAVELER_HEIGHT}`}>
      {/* Sac à dos, derrière le corps */}
      <Rect x={packX} y={52} width={15} height={34} rx={6} fill={look.backpack} />
      {/* Jambes */}
      {look.shorts ? (
        <G>
          <Rect x={20} y={96} width={8} height={32} rx={4} fill={look.skin} />
          <Rect x={32} y={96} width={8} height={32} rx={4} fill={look.skin} />
          <Rect x={17} y={86} width={26} height={18} rx={5} fill={look.bottom} />
        </G>
      ) : (
        <Path d="M17 86 h26 l-1 44 h-10 l-2 -30 l-2 30 h-10 z" fill={look.bottom} />
      )}
      {/* Chaussures */}
      <Ellipse cx={22} cy={132} rx={8} ry={5} fill={look.shoes} />
      <Ellipse cx={38} cy={132} rx={8} ry={5} fill={look.shoes} />
      {/* Bras */}
      <Rect x={10} y={56} width={8} height={30} rx={4} fill={look.skin} />
      <Rect x={42} y={56} width={8} height={30} rx={4} fill={look.skin} />
      {/* Haut */}
      <Rect x={15} y={50} width={30} height={40} rx={9} fill={look.top} />
      {/* Bretelles du sac */}
      <Rect x={look.packSide === 'left' ? 19 : 35} y={51} width={5} height={30} rx={2} fill={look.backpack} />
      {/* Cou et tête */}
      <Rect x={26} y={42} width={8} height={10} rx={3} fill={look.skin} />
      <Circle cx={30} cy={32} r={13} fill={look.skin} />
      <Hair id={id} />
      {/* Visage : yeux et sourire */}
      <Circle cx={25.5} cy={33} r={1.6} fill={P.hair} />
      <Circle cx={34.5} cy={33} r={1.6} fill={P.hair} />
      <Path d="M25.5 38 q4.5 4 9 0" stroke={P.hair} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** Coiffure (et accessoires) de chaque voyageur. */
function Hair({ id }: { id: TravelerId }) {
  switch (id) {
    case 'curly':
      return (
        <G fill={P.hair}>
          <Circle cx={21} cy={24} r={6} />
          <Circle cx={28} cy={19} r={7} />
          <Circle cx={36} cy={20} r={6.5} />
          <Circle cx={41} cy={26} r={5} />
        </G>
      );
    case 'hat':
      return (
        <G>
          <Path d="M17 36 q-2 -14 13 -14 q15 0 13 14 q-2 -6 -13 -7 q-11 1 -13 7 z" fill={P.hair} />
          <Ellipse cx={30} cy={23} rx={20} ry={5} fill={P.straw} />
          <Path d="M20 23 q0 -12 10 -12 q10 0 10 12 z" fill={P.straw} />
          <Rect x={20} y={18} width={20} height={3.5} fill={P.orange} />
        </G>
      );
    case 'beard':
      return (
        <G>
          <G fill={P.hair}>
            <Circle cx={22} cy={23} r={6} />
            <Circle cx={30} cy={19} r={7} />
            <Circle cx={38} cy={23} r={6} />
          </G>
          <Path d="M18.5 35 q1 11 11.5 12 q10.5 -1 11.5 -12 q-3 5 -11.5 5 q-8.5 0 -11.5 -5 z" fill={P.hair} />
          <Circle cx={25.5} cy={33} r={3.6} stroke={P.straw} strokeWidth={1.3} fill="none" />
          <Circle cx={34.5} cy={33} r={3.6} stroke={P.straw} strokeWidth={1.3} fill="none" />
        </G>
      );
    case 'bun':
      return (
        <G fill={P.hair}>
          <Circle cx={36} cy={14} r={6} />
          <Path d="M17 32 q0 -14 13 -14 q13 0 13 14 q-5 -8 -13 -8 q-8 0 -13 8 z" />
        </G>
      );
  }
}
