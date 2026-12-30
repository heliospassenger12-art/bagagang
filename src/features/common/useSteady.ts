import { useMemo, useState } from 'react';

import { sameContent } from '@/domain/sameContent';

/**
 * La même valeur tant que son CONTENU ne change pas, même si on nous en donne une copie neuve : ce qui en dépend (une carte
 * qui se recadre, une bande qui revient au début) ne bouge que s'il y a vraiment du nouveau.
 */
export function useSteady<T>(value: T): T {
  const [kept, setKept] = useState<{ value: T }>(() => ({ value }));
  const same = useMemo(() => sameContent(kept.value, value), [kept, value]);
  if (same) return kept.value;
  setKept({ value });
  return value;
}
