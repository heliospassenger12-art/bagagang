import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Pet } from '@/domain/companions';
import { brand } from '@/ui/brand';

const P = brand.people;

/** Bébé assis, dessiné dans le même style que les voyageurs (grille de 60 × 60). */
export function BabyFigure({ width }: { width: number }) {
  return (
    <Figure width={width}>
      <Ellipse cx={19} cy={53} rx={10} ry={5.5} fill={P.skinLight} />
      <Ellipse cx={41} cy={53} rx={10} ry={5.5} fill={P.skinLight} />
      <Rect x={17} y={31} width={26} height={24} rx={11} fill={P.straw} />
      <Rect x={11} y={36} width={9} height={14} rx={4.5} fill={P.skinLight} />
      <Rect x={40} y={36} width={9} height={14} rx={4.5} fill={P.skinLight} />
      <Circle cx={30} cy={20} r={14} fill={P.skinLight} />
      <Path d="M28 7 q5 -5 6 0 q-1 3 -4 2" stroke={P.hair} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Eyes x={30} y={20} gap={5.5} />
      <Circle cx={30} cy={27} r={3.4} fill={P.orange} />
      <Circle cx={30} cy={27} r={1.4} fill={P.cream} />
    </Figure>
  );
}

/** Les animaux du voyage. « Autre » : une patte, on ne devine pas à quoi il ressemble. */
export function PetFigure({ pet, width }: { pet: Pet; width: number }) {
  return <Figure width={width}>{PET_DRAWINGS[pet]}</Figure>;
}

function Figure({ width, children }: { width: number; children: ReactNode }) {
  return (
    <Svg width={width} height={width} viewBox="0 0 60 60">
      {children}
    </Svg>
  );
}

function Eyes({ x, y, gap }: { x: number; y: number; gap: number }) {
  return (
    <G fill={P.hair}>
      <Circle cx={x - gap} cy={y} r={1.8} />
      <Circle cx={x + gap} cy={y} r={1.8} />
    </G>
  );
}

const smile = (x: number, y: number) => <Path d={`M${x - 4} ${y} q2 3 4 0 q2 3 4 0`} stroke={P.hair} strokeWidth={1.5} strokeLinecap="round" fill="none" />;

const PET_DRAWINGS: Record<Pet, ReactNode> = {
  dog: (
    <>
      <Path d="M44 48 q10 -3 8 -13" stroke={P.skinMedium} strokeWidth={5} strokeLinecap="round" fill="none" />
      <Rect x={16} y={30} width={28} height={27} rx={12} fill={P.skinMedium} />
      <Ellipse cx={30} cy={48} rx={8} ry={9} fill={P.cream} />
      <Ellipse cx={21} cy={56} rx={6} ry={3.5} fill={P.cream} />
      <Ellipse cx={39} cy={56} rx={6} ry={3.5} fill={P.cream} />
      <Circle cx={30} cy={21} r={14} fill={P.skinMedium} />
      <Ellipse cx={16} cy={21} rx={5} ry={10} fill={P.skinDark} />
      <Ellipse cx={44} cy={21} rx={5} ry={10} fill={P.skinDark} />
      <Ellipse cx={30} cy={27} rx={7.5} ry={6} fill={P.cream} />
      <Eyes x={30} y={19} gap={5.5} />
      <Ellipse cx={30} cy={24.5} rx={2.8} ry={2} fill={P.hair} />
      {smile(30, 28)}
      <Rect x={20} y={34} width={20} height={4} rx={2} fill={P.teal} />
    </>
  ),
  cat: (
    <>
      <Path d="M42 52 q14 0 10 -18" stroke={P.navy} strokeWidth={4.5} strokeLinecap="round" fill="none" />
      <Path d="M17 57 q-2 -26 13 -26 q15 0 13 26 z" fill={P.navy} />
      <Path d="M17 20 l0 -14 l10 7 z M43 20 l0 -14 l-10 7 z" fill={P.navy} />
      <Path d="M20 14 l0 -4 l4 3 z M40 14 l0 -4 l-4 3 z" fill={P.orange} />
      <Circle cx={30} cy={22} r={13.5} fill={P.navy} />
      <Ellipse cx={24.5} cy={21} rx={2.8} ry={3.2} fill={P.straw} />
      <Ellipse cx={35.5} cy={21} rx={2.8} ry={3.2} fill={P.straw} />
      <Eyes x={30} y={21} gap={5.5} />
      <Path d="M28.3 26 h3.4 l-1.7 2 z" fill={P.orange} />
      <Path d="M22 27 l-9 -1 M22 29.5 l-8 2 M38 27 l9 -1 M38 29.5 l8 2" stroke={P.cream} strokeWidth={1} strokeLinecap="round" />
      <Ellipse cx={24} cy={56} rx={5} ry={3} fill={P.cream} />
      <Ellipse cx={36} cy={56} rx={5} ry={3} fill={P.cream} />
    </>
  ),
  rabbit: (
    <>
      <Ellipse cx={23} cy={13} rx={5} ry={13} fill={P.khaki} />
      <Ellipse cx={37} cy={13} rx={5} ry={13} fill={P.khaki} />
      <Ellipse cx={23} cy={14} rx={2.2} ry={9} fill={P.skinLight} />
      <Ellipse cx={37} cy={14} rx={2.2} ry={9} fill={P.skinLight} />
      <Ellipse cx={30} cy={47} rx={14} ry={11} fill={P.khaki} />
      <Ellipse cx={30} cy={50} rx={7} ry={7} fill={P.cream} />
      <Circle cx={30} cy={31} r={12} fill={P.khaki} />
      <Eyes x={30} y={30} gap={5} />
      <Path d="M28.3 33.5 h3.4 l-1.7 2 z" fill={P.orange} />
      {smile(30, 36.5)}
      <Ellipse cx={22} cy={57} rx={6} ry={3} fill={P.cream} />
      <Ellipse cx={38} cy={57} rx={6} ry={3} fill={P.cream} />
    </>
  ),
  rodent: (
    <>
      <Circle cx={17} cy={26} r={6} fill={P.skinDark} />
      <Circle cx={43} cy={26} r={6} fill={P.skinDark} />
      <Circle cx={17} cy={26} r={3} fill={P.skinLight} />
      <Circle cx={43} cy={26} r={3} fill={P.skinLight} />
      <Ellipse cx={30} cy={41} rx={18} ry={17} fill={P.skinMedium} />
      <Ellipse cx={30} cy={47} rx={11} ry={10} fill={P.cream} />
      <Circle cx={18.5} cy={38} r={4} fill={P.cream} />
      <Circle cx={41.5} cy={38} r={4} fill={P.cream} />
      <Eyes x={30} y={34} gap={6} />
      <Ellipse cx={30} cy={37.5} rx={2} ry={1.5} fill={P.hair} />
      {smile(30, 39.5)}
      <Circle cx={25} cy={48} r={3} fill={P.skinLight} />
      <Circle cx={35} cy={48} r={3} fill={P.skinLight} />
      <Ellipse cx={23} cy={57} rx={5} ry={2.5} fill={P.skinLight} />
      <Ellipse cx={37} cy={57} rx={5} ry={2.5} fill={P.skinLight} />
    </>
  ),
  bird: (
    <>
      <Path d="M44 42 l12 9 l-14 1 z" fill={P.tealDark} />
      <Path d="M26 52 v6 M34 52 v6" stroke={P.orange} strokeWidth={2.5} strokeLinecap="round" />
      <Ellipse cx={30} cy={36} rx={17} ry={18} fill={P.teal} />
      <Ellipse cx={27} cy={42} rx={9} ry={11} fill={P.cream} />
      <Path d="M30 19 q-3 -10 4 -11 q-1 5 3 4 q0 5 -3 8 z" fill={P.tealDark} />
      <Path d="M39 33 q10 6 3 16 q-9 -3 -8 -14 z" fill={P.tealDark} />
      <Eyes x={27} y={28} gap={5.5} />
      <Path d="M23.5 31 h7 l-3.5 5.5 z" fill={P.orange} />
    </>
  ),
  other: (
    <>
      <Circle cx={30} cy={32} r={25} fill={P.straw} />
      <G fill={P.tealDark}>
        <Ellipse cx={30} cy={40} rx={9} ry={7.5} />
        <Ellipse cx={17.5} cy={31} rx={4} ry={5} />
        <Ellipse cx={25.5} cy={23} rx={4} ry={5.2} />
        <Ellipse cx={34.5} cy={23} rx={4} ry={5.2} />
        <Ellipse cx={42.5} cy={31} rx={4} ry={5} />
      </G>
    </>
  ),
};
