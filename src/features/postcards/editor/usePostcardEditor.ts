/**
 * État de l'éditeur de cartes postales : le dessin en cours, l'historique annuler / rétablir,
 * la face affichée, l'outil ouvert et l'élément sélectionné.
 *
 * Deux façons de modifier le dessin :
 * - `apply` valide une modification (une étape de l'historique) ;
 * - `preview` montre une modification EN COURS (geste, curseur que l'on fait glisser) sans toucher
 *   à l'historique ; `commitPreview` la valide d'un coup à la fin du geste.
 */
import { useCallback, useMemo, useRef, useState } from 'react';

import type { BackZoneId } from '@/domain/postcardBack';
import { findLayer, visibleSlotCount } from '@/domain/postcardEdit';
import {
  canRedo,
  canUndo,
  commitHistory,
  createHistory,
  pruneHistory,
  redoHistory,
  undoHistory,
  type History,
} from '@/domain/postcardHistory';
import type { TemplateContext } from '@/domain/postcardTemplates';
import { sameDesign, type PostcardDesign, type PostcardLayer, type PostcardSide } from '@/domain/postcards';

export const FRONT_TOOLS = ['templates', 'photos', 'frame', 'filters', 'text', 'stickers', 'background'] as const;
export const BACK_TOOLS = ['message', 'signature', 'stamp', 'postmark', 'recipient', 'paper'] as const;
export type FrontTool = (typeof FRONT_TOOLS)[number];
export type BackTool = (typeof BACK_TOOLS)[number];
export type EditorTool = FrontTool | BackTool;

export type EditorSelection = { kind: 'layer'; id: string } | { kind: 'slot'; index: number } | null;

/** Outil du verso qui correspond à une zone touchée sur la carte. */
const ZONE_TOOLS: Record<BackZoneId, BackTool> = {
  message: 'message',
  signature: 'signature',
  stamp: 'stamp',
  postmark: 'postmark',
  airmail: 'postmark',
  address: 'recipient',
};

/** Zone du verso mise en avant pour un outil. */
export const TOOL_ZONES: Record<BackTool, BackZoneId | null> = {
  message: 'message',
  signature: 'signature',
  stamp: 'stamp',
  postmark: 'postmark',
  recipient: 'address',
  paper: null,
};

export type DesignChange = (design: PostcardDesign) => PostcardDesign;

export interface PostcardEditorApi {
  /** Dessin affiché : la modification en cours si un geste est actif, sinon le dessin validé. */
  design: PostcardDesign;
  /** Dernier dessin validé (sans la modification en cours). */
  committed: PostcardDesign;
  /** Pré-remplissage venu du voyage (modèles, « Surprends-moi »). */
  ctx: TemplateContext;
  apply: (change: DesignChange) => void;
  preview: (change: DesignChange) => void;
  commitPreview: () => void;
  cancelPreview: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Oublie les étapes de l'historique que `keep` refuse (photos effacées à l'enregistrement). */
  prune: (keep: (design: PostcardDesign) => boolean) => void;
  side: PostcardSide;
  setSide: (side: PostcardSide) => void;
  tool: EditorTool;
  setTool: (tool: EditorTool) => void;
  selection: EditorSelection;
  select: (selection: EditorSelection) => void;
  /** Calque sélectionné (s'il existe encore dans le dessin affiché). */
  selectedLayer: PostcardLayer | undefined;
  /** Emplacement photo sur lequel portent les outils Photos et Filtres (toujours visible). */
  activeSlot: number;
  /** Ouvre l'outil du verso qui correspond à la zone touchée. */
  openZone: (zone: BackZoneId) => void;
}

export function usePostcardEditor(initial: PostcardDesign, ctx: TemplateContext): PostcardEditorApi {
  const [history, setHistory] = useState<History<PostcardDesign>>(() => createHistory(initial));
  const [live, setLive] = useState<PostcardDesign | null>(null);
  const [side, setSideState] = useState<PostcardSide>('front');
  const [frontTool, setFrontTool] = useState<FrontTool>('templates');
  const [backTool, setBackTool] = useState<BackTool>('message');
  const [selection, setSelection] = useState<EditorSelection>(null);
  const [slot, setSlot] = useState(0);

  // Copies toujours à jour, lues par les gestes sans attendre le prochain affichage.
  // Elles sont écrites en même temps que l'état (jamais pendant l'affichage).
  const historyRef = useRef(history);
  const liveRef = useRef<PostcardDesign | null>(null);

  const writeHistory = useCallback((change: (current: History<PostcardDesign>) => History<PostcardDesign>) => {
    const next = change(historyRef.current);
    historyRef.current = next;
    setHistory(next);
  }, []);

  const writeLive = useCallback((next: PostcardDesign | null) => {
    liveRef.current = next;
    setLive(next);
  }, []);

  const apply = useCallback(
    (change: DesignChange) => {
      writeLive(null);
      writeHistory((current) => commitHistory(current, change(current.present), { same: sameDesign }));
    },
    [writeHistory, writeLive],
  );

  const preview = useCallback(
    (change: DesignChange) => {
      writeLive(change(historyRef.current.present));
    },
    [writeLive],
  );

  const commitPreview = useCallback(() => {
    const pending = liveRef.current;
    if (!pending) return;
    writeLive(null);
    writeHistory((current) => commitHistory(current, pending, { same: sameDesign }));
  }, [writeHistory, writeLive]);

  const cancelPreview = useCallback(() => writeLive(null), [writeLive]);

  const undo = useCallback(() => {
    writeLive(null);
    writeHistory((current) => undoHistory(current));
  }, [writeHistory, writeLive]);

  const redo = useCallback(() => {
    writeLive(null);
    writeHistory((current) => redoHistory(current));
  }, [writeHistory, writeLive]);

  const prune = useCallback(
    (keep: (design: PostcardDesign) => boolean) => {
      writeHistory((current) => pruneHistory(current, keep));
    },
    [writeHistory],
  );

  const select = useCallback((next: EditorSelection) => {
    setSelection(next);
    if (next?.kind === 'slot') {
      setSlot(next.index);
      // Toucher une photo ouvre l'outil Photos, sauf si l'on est déjà en train de régler son filtre ou son cadre.
      setFrontTool((tool) => (tool === 'filters' || tool === 'frame' || tool === 'photos' ? tool : 'photos'));
    }
    if (next?.kind === 'layer') {
      const layer = findLayer(liveRef.current ?? historyRef.current.present, next.id);
      if (layer) setFrontTool(layer.kind === 'text' ? 'text' : 'stickers');
    }
  }, []);

  const setSide = useCallback((next: PostcardSide) => {
    setSideState(next);
    setSelection(null);
  }, []);

  const setTool = useCallback((tool: EditorTool) => {
    if ((FRONT_TOOLS as readonly string[]).includes(tool)) {
      setFrontTool(tool as FrontTool);
      // Changer d'outil lâche le calque sélectionné, sauf si l'outil est justement celui de ce calque.
      setSelection((current) => {
        if (current?.kind !== 'layer') return current;
        const layer = findLayer(historyRef.current.present, current.id);
        const own = layer?.kind === 'text' ? 'text' : 'stickers';
        return tool === own ? current : null;
      });
    } else {
      setBackTool(tool as BackTool);
    }
  }, []);

  const openZone = useCallback((zone: BackZoneId) => setBackTool(ZONE_TOOLS[zone]), []);

  const design = live ?? history.present;
  const selectedLayer = selection?.kind === 'layer' ? findLayer(design, selection.id) : undefined;
  const activeSlot = Math.min(slot, visibleSlotCount(design) - 1);

  return useMemo(
    () => ({
      design,
      committed: history.present,
      ctx,
      apply,
      preview,
      commitPreview,
      cancelPreview,
      undo,
      redo,
      canUndo: canUndo(history),
      canRedo: canRedo(history),
      prune,
      side,
      setSide,
      tool: side === 'front' ? frontTool : backTool,
      setTool,
      selection,
      select,
      selectedLayer,
      activeSlot,
      openZone,
    }),
    [
      design,
      history,
      ctx,
      apply,
      preview,
      commitPreview,
      cancelPreview,
      undo,
      redo,
      prune,
      side,
      setSide,
      frontTool,
      backTool,
      setTool,
      selection,
      select,
      selectedLayer,
      activeSlot,
      openZone,
    ],
  );
}
