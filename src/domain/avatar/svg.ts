/** Écrit un dessin d'avatar en SVG : une seule image au lieu de quatre-vingts tracés (site, livre du voyage). */
import type { AvatarDrawing } from './draw';
import { groupsOf, type AvatarShape } from './kit';

/**
 * Les tracés, sans la balise `<svg>`. `id` : début des noms de découpe, unique dans la page. Rien n'est échappé : les
 * tracés et les couleurs viennent de notre dessin. La seule valeur reçue d'un autre, la couleur de la personne, est
 * vérifiée par `backdropShapes` (et déjà à la réception, `checkedCard`).
 */
export function svgBody(shapes: readonly AvatarShape[], id: string): string {
  const clips = new Map<string, string>();
  const clipped = (d: string | undefined): string => {
    if (d === undefined) return '';
    if (!clips.has(d)) clips.set(d, `${id}${clips.size}`);
    return ` clip-path='url(#${clips.get(d)})'`;
  };
  const path = ({ d, fill, stroke, width = 1, opacity, clip, flat }: AvatarShape): string =>
    [
      `<path d='${d}' fill='${fill ?? 'none'}'`,
      stroke ? ` stroke='${stroke}' stroke-width='${width}' stroke-linecap='${flat ? 'butt' : 'round'}' stroke-linejoin='round'` : '',
      opacity === undefined ? '' : ` opacity='${opacity}'`,
      clipped(clip),
      '/>',
    ].join('');
  const body = groupsOf(shapes).map((group) => {
    const paths = group.shapes.map(path).join('');
    return group.within === undefined ? paths : `<g${clipped(group.within)}>${paths}</g>`;
  });
  const defs = [...clips].map(([d, name]) => `<clipPath id='${name}'><path d='${d}'/></clipPath>`);
  return (defs.length > 0 ? `<defs>${defs.join('')}</defs>` : '') + body.join('');
}

export const avatarSvg = ({ shapes, view }: AvatarDrawing): string => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${view.join(' ')}'>${svgBody(shapes, 'c')}</svg>`;

/** La même image, à mettre telle quelle dans `<img src>`. */
export const avatarUri = (drawing: AvatarDrawing): string => `data:image/svg+xml,${avatarSvg(drawing).replace(/[#%<>]/g, (sign) => encodeURIComponent(sign))}`;
