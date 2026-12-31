import type { ReactNode } from 'react';

const plain = (child: unknown) => typeof child !== 'object' || child === null;

/**
 * En français, « ? », « ! », « : », « ; » et le guillemet fermant restent collés au mot d'avant, le guillemet ouvrant au mot
 * d'après : jamais seuls au bord d'une ligne. Les textes, eux, s'écrivent avec des espaces ordinaires.
 */
export function glued(children: ReactNode): ReactNode {
  if (typeof children === 'string') return children.replace(/ (?=[!?:;»])/g, '\u00a0').replace(/« /g, '«\u00a0');
  // Un texte écrit en plusieurs morceaux (« {jour} · {heure} ») ; avec un composant dedans, on n'y touche pas.
  return Array.isArray(children) && children.every(plain) ? children.map((child) => glued(child as ReactNode)) : children;
}
