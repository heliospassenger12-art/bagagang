import { useEffect, useState } from 'react';

import type { DrawnPostcard } from '@/domain/postcardDelivery';
import type { PrintPlan } from '@/domain/postcardPrint';

import { drawCardPdf } from '../render/cardPdf';

/** Voir `useCardPdf.ts`. */
export function useCardPdf(drawn: DrawnPostcard | null, plan: PrintPlan, { title, caption }: { title: string; caption: string }): string | null | undefined {
  const [made, setMade] = useState<{ drawn: DrawnPostcard; plan: PrintPlan; uri: string | null } | null>(null);
  useEffect(() => {
    if (!drawn) return;
    let cancelled = false;
    void drawCardPdf(plan, drawn, { title, caption }).then((uri) => {
      if (!cancelled) setMade({ drawn, plan, uri });
      else if (uri) URL.revokeObjectURL(uri);
    });
    return () => {
      cancelled = true;
    };
  }, [caption, drawn, plan, title]);
  useEffect(
    () => () => {
      if (made?.uri) URL.revokeObjectURL(made.uri);
    },
    [made],
  );
  if (!drawn) return null;
  return made && made.drawn === drawn && made.plan === plan ? made.uri : undefined;
}
