import { useCallback, useState } from 'react';

/**
 * L'étape que l'on vient de toucher. Elle ne vaut que pour CETTE route : une fois les étapes modifiées, plus rien n'est
 * choisi (la troisième étape n'existe peut-être plus, ou c'est une autre ville).
 */
export function usePickedStop(route: string): readonly [number | null, (index: number | null) => void] {
  const [picked, setPicked] = useState<{ route: string; index: number } | null>(null);
  const pick = useCallback((index: number | null) => setPicked(index === null ? null : { route, index }), [route]);
  return [picked?.route === route ? picked.index : null, pick];
}
