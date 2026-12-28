import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';

import { captureSettleMs, postcardRenderFonts } from '@/domain/postcardDelivery';
import { isPictureSticker } from '@/domain/postcardPictures';
import { postcardDesignFiles, type PostcardDesign } from '@/domain/postcards';
import type { ID, Postcard } from '@/domain/types';
import { canCaptureViews } from '@/services/capture';
import { useIsOffline } from '@/services/network';
import { hasPostcardRenders, savePostcardRenders } from '@/services/postcardDelivery';

import { loadPostcardFonts, usePostcardFontsState, type PostcardCaptureHandle } from '../render';

/**
 * État des images finales (recto et verso en haute définition) :
 * - `unsupported` : cet appareil ne sait pas « photographier » la carte (navigateur) ;
 * - `preparing` : les images se fabriquent, ou attendent que l'écran soit prêt ;
 * - `ready` : les deux images existent et correspondent au dessin actuel ;
 * - `failed` : la fabrication a échoué ; on ne réessaie pas tout seul, la personne peut le demander.
 *   Cas particulier (`fontsMissing`) : les polices de la carte ne sont pas chargées ; aucune image
 *   n'est enregistrée sans elles, et la fabrication repart toute seule dès qu'elles arrivent.
 */
export type PostcardRenderStatus = 'unsupported' | 'preparing' | 'ready' | 'failed';

export interface PostcardRenders {
  status: PostcardRenderStatus;
  /** `failed` parce que les polices de la carte manquent (ex. Expo Go ouvert sans réseau). */
  fontsMissing: boolean;
  /** Refaire les images maintenant, même si elles existent déjà (relance aussi les polices). */
  retry: () => void;
  /** Fabrique l'image unique « recto + verso » (fichier temporaire). `null` si c'est impossible. */
  captureCombined: () => Promise<string | null>;
}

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
 * affiché (`enabled`), que les polices dont la carte a besoin soient chargées et que les photos
 * aient eu le temps de s'afficher. Une seule tentative automatique par dessin : en cas d'échec,
 * c'est le bouton « Refaire les images » qui relance.
 *
 * Polices : une image enregistrée SANS elles partirait (message, impression, Photos) dans la police
 * du téléphone, sans que personne ne le voie. On n'enregistre donc rien tant qu'elles manquent ;
 * passé le délai d'attente (ou en cas d'erreur), on l'explique (`fontsMissing`), et l'on recommence
 * tout seul dès qu'elles arrivent (retour du réseau, « Refaire les images »). Une carte écrite
 * seulement dans la police du téléphone n'attend rien.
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
  const fontsState = usePostcardFontsState();
  // Polices embarquées que la carte utilise (recto et verso). Aucune : rien à attendre.
  const needsFonts = useMemo(() => postcardRenderFonts(design).length > 0, [design]);
  const fontsOk = !needsFonts || fontsState === 'ready';
  // Échec ou délai dépassé : on ne reste pas bloqué sur « préparation », on dit ce qui manque.
  const fontsLacking = needsFonts && fontsState === 'failed';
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
  const settleMs = captureSettleMs(
    postcardDesignFiles(design).length + design.front.layers.filter((layer) => layer.kind === 'sticker' && layer.mode === 'art' && isPictureSticker(layer.art)).length,
  );
  const active = enabled && fontsOk && canCaptureViews;

  // Retour du réseau (Expo Go : le lien avec l'ordinateur revient) : on relance les polices si elles
  // avaient échoué. Sans effet si elles sont prêtes ou déjà en route.
  const offline = useIsOffline();
  const wasOffline = useRef(offline);
  useEffect(() => {
    const back = wasOffline.current && !offline;
    wasOffline.current = offline;
    if (back) loadPostcardFonts();
  }, [offline]);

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
        // On attend que la fiche soit affichée et les polices chargées. Polices introuvables : on le
        // dit, plutôt que d'enregistrer des images dans la police du téléphone. Dès qu'elles
        // arrivent, `active` passe à vrai et la fabrication repart d'elle-même.
        setStatus(enabled && fontsLacking ? 'failed' : 'preparing');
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
  }, [active, actorId, backFile, design, enabled, fontsLacking, frontFile, postcardId, request, stageRef]);

  const retry = useCallback(() => {
    // Les polices manquaient peut-être (réseau revenu) : on relance aussi leur chargement.
    loadPostcardFonts();
    setRequest((count) => count + 1);
  }, []);

  const captureCombined = useCallback(async (): Promise<string | null> => {
    if (!canCaptureViews) return null;
    // Sans les polices de la carte, l'image partirait dans la police du téléphone : on ne la fait pas.
    if (!fontsOk) return null;
    // La scène vient peut-être d'être affichée : on laisse aux photos le temps d'apparaître.
    const wait = settledAt.current - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return (await stageRef.current?.capture('both', { quality: COMBINED_QUALITY })) ?? null;
    } catch {
      return null;
    }
  }, [fontsOk, stageRef]);

  return { status, fontsMissing: status === 'failed' && fontsLacking, retry, captureCombined };
}
