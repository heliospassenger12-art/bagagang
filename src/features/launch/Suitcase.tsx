import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface SuitcaseProps {
  width: number;
  height: number;
  body: string;
  /** Couleur des sangles, de la poignée et des roulettes. */
  ink: string;
  /** Couleur de l'autocollant rond. */
  sticker: string;
}

/** Une valise de la bande : corps arrondi, poignée, deux sangles, un autocollant et deux roulettes. */
export function Suitcase({ width, height, body, ink, sticker }: SuitcaseProps) {
  // Dessin sur une grille de 100 de large ; la hauteur suit la valise.
  const h = (height / width) * 100;
  const top = 18;
  const bottom = h - 10;
  return (
    <Svg width={width} height={height} viewBox={`0 0 100 ${h}`}>
      {/* Poignée */}
      <Path
        d={`M34 ${top + 2} V8 a6 6 0 0 1 6 -6 h20 a6 6 0 0 1 6 6 V${top + 2}`}
        stroke={ink}
        strokeWidth={7}
        strokeLinecap="round"
        fill="none"
      />
      {/* Corps */}
      <Rect x={4} y={top} width={92} height={bottom - top} rx={18} fill={body} />
      {/* Sangles */}
      <Rect x={24} y={top} width={9} height={bottom - top} fill={ink} opacity={0.22} />
      <Rect x={67} y={top} width={9} height={bottom - top} fill={ink} opacity={0.22} />
      {/* Autocollant */}
      <Circle cx={50} cy={top + (bottom - top) * 0.42} r={13} fill={sticker} />
      {/* Roulettes */}
      <Circle cx={22} cy={bottom + 4} r={6} fill={ink} />
      <Circle cx={78} cy={bottom + 4} r={6} fill={ink} />
    </Svg>
  );
}
