import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { captureSettleMs } from '@/domain/postcardDelivery';
import { postcardDesignFiles, type PostcardDesign } from '@/domain/postcards';
import type { ID, Postcard } from '@/domain/types';
import { canCaptureViews } from '@/services/capture';
import { hasPostcardRenders, savePostcardRenders } from '@/services/postcardDelivery';

import { usePostcardFonts, type PostcardCaptureHandle } from '../render';

/**
 * État des images finales (recto et verso en haute définition) :
 * - `unsupported` : cet appareil ne sait pas « photographier » la carte (navigateur) ;
 * - `preparing` : les images se fabriquent, ou attendent que l'écran soit prêt ;
 * - `ready` : les deux images existent et correspondent au dessin actuel ;
 * - `failed` : la fabrication a échoué ; on ne réessaie pas tout seul, la personne peut le demander.
 */
export type PostcardRenderStatus = 'unsupported' | 'preparing' | 'ready' | 'failed';

export interface PostcardRenders {
  status: PostcardRenderStatus;
  /** Refaire les images maintenant, même si elles existent déjà. */
  retry: () => void;
  /** Fabrique l'image unique « recto + verso » (fichier temporaire). `null` si c'est impossible. */
  captureCombined: () => Promise<string | null>;
}

/** Attente maximale des polices des cartes : passé ce délai, on fabrique les images sans elles. */
const FONTS_WAIT_MS = 4000;
/** Qualité de l'image « recto + verso » : un peu plus légère, elle part mieux par message. */
const COMBINED_QUALITY = 0.85;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fabrique et tient à jour les images finales d'une carte.
 *
 * Les images sont refaites toutes seules quand elles manquent : première ouverture de la fiche, ou
 * carte modifiée depuis (le service les oublie dès que le dessin change). On attend que l'écran soit
 * affiché (`enabled`), que les polices soient chargées et que les photos aient eu le temps de
 * s'afficher. Une seule tentative automatique par dessin : en cas d'échec, c'est le bouton
 * « Refaire les images » qui relance.
 *
 * @param enabled Vrai quand l'auteur de la carte regarde la fiche (écran au premier plan).
 * @param stageRef Référence posée par l'écran sur `<PostcardCaptureStage ref={…} />`.
 */
export function usePostcardRenders(
  postcard: Postcard,
  design: PostcardDesign,
  actorId: ID,
  enabled: boolean,
  stageRef: RefObject<PostcardCaptureHandle | null>,
): PostcardRenders {
  const fontsReady = usePostcardFonts();
  // Si les polices n'arrivent jamais (fichier illisible), on ne reste pas bloqué sur « préparation ».
  const [fontsWaited, setFontsWaited] = useState(false);
  const [status, setStatus] = useState<PostcardRenderStatus>(canCaptureViews ? 'preparing' : 'unsupported');
  // Demandes manuelles (« Refaire les images ») : `request` compte les demandes, `handled` celles traitées.
  const [request, setRequest] = useState(0);
  const handled = useRef(0);
  // Dessin pour lequel une fabrication automatique a déjà été tentée.
  const tried = useRef<PostcardDesign | null>(null);
  // Heure à partir de laquelle la scène de capture a eu le temps d'afficher ses photos.
  const settledAt = useRef(0);

  const postcardId = postcard.id;
  const { frontFile, backFile } = postcard;
  const settleMs = captureSettleMs(postcardDesignFiles(design).length);
  const active = enabled && (fontsReady || fontsWaited) && canCaptureViews;

  useEffect(() => {
    const timer = setTimeout(() => setFontsWaited(true), FONTS_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!active) return;
    settledAt.current = Date.now() + settleMs;
  }, [active, design, settleMs]);

  useEffect(() => {
    if (!canCaptureViews) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const capture = async () => {
      if (cancelled) return;
      const stage = stageRef.current;
      tried.current = design;
      handled.current = request;
      const front = stage ? await stage.capture('front') : null;
      const back = stage && front ? await stage.capture('back') : null;
      if (cancelled) {
        // Écran quitté pendant la capture : rien n'est enregistré, on réessaiera au retour.
        tried.current = null;
        return;
      }
      if (!front || !back) {
        setStatus('failed');
        return;
      }
      try {
        await savePostcardRenders(postcardId, { design, front, back }, actorId);
        if (!cancelled) setStatus('ready');
      } catch {
        if (!cancelled) setStatus('failed');
      }
    };

    const check = async () => {
      const forced = request > handled.current;
      const upToDate = !forced && (await hasPostcardRenders({ frontFile, backFile }));
      if (cancelled) return;
      if (upToDate) {
        setStatus('ready');
        return;
      }
      if (!active) {
        // On attend que la fiche soit affichée et les polices chargées.
        setStatus('preparing');
        return;
      }
      if (!forced && tried.current === design) {
        setStatus('failed');
        return;
      }
      setStatus('preparing');
      timer = setTimeout(() => void capture(), Math.max(0, settledAt.current - Date.now()));
    };

    void check();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [active, actorId, backFile, design, frontFile, postcardId, request, stageRef]);

  const retry = useCallback(() => setRequest((count) => count + 1), []);

  const captureCombined = useCallback(async (): Promise<string | null> => {
    if (!canCaptureViews) return null;
    // La scène vient peut-être d'être affichée : on laisse aux photos le temps d'apparaître.
    const wait = settledAt.current - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return (await stageRef.current?.capture('both', { quality: COMBINED_QUALITY })) ?? null;
    } catch {
      return null;
    }
  }, [stageRef]);

  return { status, retry, captureCombined };
}
