import { memo, useId, useMemo } from 'react';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { groupsOf, type AvatarShape } from '@/domain/avatar';

import type { AvatarPictureProps } from './AvatarPicture.types';

/** Un dessin d'avatar dans l'app (le site a son jumeau `.web`). */
export const AvatarPicture = memo(function AvatarPicture({ drawing, width, height }: AvatarPictureProps) {
  // Un nom à soi : deux dessins affichés ensemble ne mélangent pas leurs découpes.
  const id = `a${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { shapes, view } = drawing;
  // Les tracés ne sont refaits que si le dessin change : une caméra qui avance ne change que le cadre.
  const paths = useMemo(() => {
    const clips = [...new Set(shapes.flatMap(({ clip, within }) => [clip, within].filter((d): d is string => d !== undefined)))];
    const clipped = (d: string | undefined) => (d === undefined ? undefined : `url(#${id}${clips.indexOf(d)})`);
    const path = ({ d, fill, stroke, width: line, opacity, clip, flat }: AvatarShape, index: number) => (
      <Path
        key={index}
        d={d}
        fill={fill ?? 'none'}
        stroke={stroke}
        strokeWidth={stroke ? (line ?? 1) : undefined}
        strokeLinecap={flat ? 'butt' : 'round'}
        strokeLinejoin="round"
        opacity={opacity}
        clipPath={clipped(clip)}
      />
    );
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
        {groupsOf(shapes).map((group, index) =>
          group.within === undefined ? (
            group.shapes.map((shape, place) => path(shape, index * 1000 + place))
          ) : (
            <G key={`g${index}`} clipPath={clipped(group.within)}>
              {group.shapes.map(path)}
            </G>
          ),
        )}
      </>
    );
  }, [id, shapes]);
  return (
    <Svg width={width} height={height ?? (width * view[3]) / view[2]} viewBox={view.join(' ')} accessible={false} pointerEvents="none">
      {paths}
    </Svg>
  );
});
