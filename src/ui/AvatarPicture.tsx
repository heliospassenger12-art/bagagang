import { memo, useId, useMemo } from 'react';
import Svg, { ClipPath, Defs, Path } from 'react-native-svg';

import type { AvatarPictureProps } from './AvatarPicture.types';

/** Un dessin d'avatar dans l'app (le site a son jumeau `.web`). */
export const AvatarPicture = memo(function AvatarPicture({ drawing, width, height }: AvatarPictureProps) {
  // Un nom à soi : deux dessins affichés ensemble ne mélangent pas leurs découpes.
  const id = `a${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { shapes, view } = drawing;
  // Les tracés ne sont refaits que si le dessin change : une caméra qui avance ne change que le cadre.
  const paths = useMemo(() => {
    const clips = [...new Set(shapes.flatMap(({ clip }) => (clip === undefined ? [] : [clip])))];
    return (
      <>
        {clips.length > 0 ? (
          <Defs>
            {clips.map((d, index) => (
              <ClipPath key={d} id={`${id}${index}`}>
                <Path d={d} />
              </ClipPath>
            ))}
          </Defs>
        ) : null}
        {shapes.map(({ d, fill, stroke, width: line, opacity, clip, flat }, index) => (
          <Path
            key={index}
            d={d}
            fill={fill ?? 'none'}
            stroke={stroke}
            strokeWidth={stroke ? (line ?? 1) : undefined}
            strokeLinecap={flat ? 'butt' : 'round'}
            strokeLinejoin="round"
            opacity={opacity}
            clipPath={clip === undefined ? undefined : `url(#${id}${clips.indexOf(clip)})`}
          />
        ))}
      </>
    );
  }, [id, shapes]);
  return (
    <Svg width={width} height={height ?? (width * view[3]) / view[2]} viewBox={view.join(' ')} accessible={false} pointerEvents="none">
      {paths}
    </Svg>
  );
});
