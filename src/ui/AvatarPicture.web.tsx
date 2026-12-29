import { memo, useId, useMemo } from 'react';

import { avatarUri, svgBody } from '@/domain/avatar';

import type { AvatarPictureProps } from './AvatarPicture.types';

/**
 * Un dessin d'avatar sur le site. Par défaut une seule image (et non quatre-vingts éléments de page) : une liste de
 * personnes reste légère. `live` : les tracés dans la page, remplacés d'un coup quand un réglage change.
 */
export const AvatarPicture = memo(function AvatarPicture({ drawing, width, height, live = false }: AvatarPictureProps) {
  const id = `a${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { shapes, view } = drawing;
  const tall = height ?? (width * view[3]) / view[2];
  const inner = useMemo(() => (live ? { __html: svgBody(shapes, id) } : null), [live, shapes, id]);
  const uri = useMemo(() => (live ? undefined : avatarUri({ shapes, view })), [live, shapes, view]);
  if (inner) return <svg width={width} height={tall} viewBox={view.join(' ')} aria-hidden style={STILL} dangerouslySetInnerHTML={inner} />;
  return <img src={uri} alt="" width={width} height={tall} draggable={false} style={STILL} />;
});

const STILL = { display: 'block', pointerEvents: 'none', userSelect: 'none' } as const;
