/**
 * Images finales d'une carte sur le site : dessinées d'avance dans un `<canvas>` (Safari n'ouvre le partage que juste
 * après un toucher) et gardées en mémoire. Rien n'est rangé : la place du navigateur est pour les photos.
 */
import { useCallback, useEffect, useMemo, useState, type RefObject } from 'react';

import { postcardRenderFonts, type DrawnPostcard } from '@/domain/postcardDelivery';
import type { PostcardDesign } from '@/domain/postcards';
import type { ID, Postcard } from '@/domain/types';

import { loadPostcardFonts, usePostcardFontsState, type PostcardCaptureHandle } from '../render';
import { drawCard, dropCard } from '../render/cardCanvas';
import type { PostcardRenders } from './usePostcardRenders';

export type { PostcardRenders, PostcardRenderStatus } from './usePostcardRenders';

/** Laisse l'écran s'ouvrir avant de dessiner. */
const PAUSE_MS = 350;

export function usePostcardRenders(
  postcard: Postcard,
  design: PostcardDesign,
  actorId: ID,
  enabled: boolean,
  stageRef: RefObject<PostcardCaptureHandle | null>,
): PostcardRenders {
  void postcard;
  void actorId;
  void stageRef;
  const fontsState = usePostcardFontsState();
  const needsFonts = useMemo(() => postcardRenderFonts(design).length > 0, [design]);
  const fontsMissing = needsFonts && fontsState === 'failed';
  const active = enabled && (!needsFonts || fontsState === 'ready');
  const [request, setRequest] = useState(0);
  const [made, setMade] = useState<{ design: PostcardDesign; request: number; drawn: DrawnPostcard | null } | null>(null);
  const current = made && made.design === design && made.request === request ? made : null;
  const wanted = active && !current;

  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const drawn = await drawCard(design);
      if (!cancelled) setMade({ design, request, drawn });
      else if (drawn) dropCard(drawn);
    }, PAUSE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [design, request, wanted]);
  useEffect(
    () => () => {
      if (made?.drawn) dropCard(made.drawn);
    },
    [made],
  );

  const retry = useCallback(() => {
    loadPostcardFonts();
    setRequest((count) => count + 1);
  }, []);
  const drawn = current?.drawn ?? null;
  const captureCombined = useCallback(async () => drawn?.both ?? null, [drawn]);
  const status = drawn ? 'ready' : current || fontsMissing ? 'failed' : 'preparing';
  return { status, fontsMissing: status === 'failed' && fontsMissing, retry, captureCombined, drawn };
}
