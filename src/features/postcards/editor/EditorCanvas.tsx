import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useRotationGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';

import { setSlotCrop, transformLayer } from '@/domain/postcardEdit';
import { cropAfterPan, cropAfterZoom, layoutGeometry } from '@/domain/postcardLayouts';
import { CARD_MATERIALS } from '@/domain/postcardPalette';
import { cardSize, type CardSize, type PostcardDesign } from '@/domain/postcards';
import { t } from '@/i18n';
import { useTheme } from '@/ui';

import { PostcardBack } from '../render/PostcardBack';
import { PostcardFront } from '../render/PostcardFront';
import { TOOL_ZONES, type BackTool, type PostcardEditorApi } from './usePostcardEditor';

export interface EditorCanvasProps {
  editor: PostcardEditorApi;
  /** Appelé quand un emplacement photo est touché (sans glissement), après sa sélection. */
  onSlotChosen?: (index: number) => void;
}

type GestureTarget = { kind: 'layer'; id: string } | { kind: 'slot'; index: number };
type GestureKind = 'pan' | 'pinch' | 'rotation';

/** Ce que les doigts ont fait depuis le début du geste (tous gestes confondus). */
interface GestureSession {
  target: GestureTarget | null;
  tx: number;
  ty: number;
  scale: number;
  /** Rotation ajoutée, en degrés. */
  rotation: number;
  active: Record<GestureKind, boolean>;
}

const MARGIN = 12;
/** Après un glissement, le navigateur envoie parfois un « clic » : on l'ignore pendant ce délai. */
const CLICK_AFTER_DRAG_MS = 120;

/** Applique le geste en cours au dessin de départ. */
function applyGesture(design: PostcardDesign, session: GestureSession, card: CardSize): PostcardDesign {
  const target = session.target;
  if (!target) return design;
  if (target.kind === 'layer') {
    return transformLayer(design, target.id, {
      dx: session.tx / card.width,
      dy: session.ty / card.height,
      scale: session.scale,
      rotation: session.rotation,
    });
  }
  const slot = layoutGeometry(design.front.layout, design.orientation).slots[target.index];
  const content = design.front.photos[target.index];
  if (!slot || !content?.photo) return design;
  // Un emplacement incliné (polaroïds) : le glissement est ramené dans le repère de la photo.
  const angle = (-slot.rotation * Math.PI) / 180;
  const dx = session.tx * Math.cos(angle) - session.ty * Math.sin(angle);
  const dy = session.tx * Math.sin(angle) + session.ty * Math.cos(angle);
  const zoomed = cropAfterZoom({ zoom: content.zoom, offsetX: content.offsetX, offsetY: content.offsetY }, session.scale);
  const moved = cropAfterPan(slot.w * card.width, slot.h * card.height, content.photo, zoomed, dx, dy);
  return setSlotCrop(design, target.index, moved);
}

/**
 * La carte au centre de l'éditeur. On touche un élément pour le choisir ; on le déplace avec un
 * doigt, on l'agrandit en pinçant et on le tourne avec deux doigts. Sur une photo, les mêmes gestes
 * la recadrent dans son emplacement. Tout cela existe aussi en boutons dans le panneau du bas.
 */
export function EditorCanvas({ editor, onSlotChosen }: EditorCanvasProps) {
  const theme = useTheme();
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [draggingSlot, setDraggingSlot] = useState<number | null>(null);
  const { design, side, selection, select, preview, commitPreview } = editor;

  // La carte prend toute la place disponible, sans jamais être coupée.
  const card = useMemo(() => {
    const shape = cardSize(design.orientation, 1000);
    const byWidth = area.width - MARGIN * 2;
    const byHeight = ((area.height - MARGIN * 2) * shape.width) / shape.height;
    return cardSize(design.orientation, Math.max(0, Math.min(byWidth, byHeight)));
  }, [design.orientation, area.width, area.height]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setArea((current) => (current.width === width && current.height === height ? current : { width, height }));
  };

  // --- Gestes -------------------------------------------------------------------
  const session = useRef<GestureSession>({
    target: null,
    tx: 0,
    ty: 0,
    scale: 1,
    rotation: 0,
    active: { pan: false, pinch: false, rotation: false },
  });
  /** Élément sous le doigt au moment où il se pose (`background` : le fond de la carte). */
  const pressed = useRef<GestureTarget | 'background' | null>(null);
  const lastDragEnd = useRef(0);
  const frame = useRef<number | null>(null);
  // Valeurs lues par les gestes, tenues à jour après chaque affichage.
  const latest = useRef({ card, selection });
  useEffect(() => {
    latest.current = { card, selection };
  }, [card, selection]);

  const flush = useCallback(() => {
    frame.current = null;
    const current = session.current;
    if (!current.target) return;
    const size = latest.current.card;
    preview((base) => applyGesture(base, current, size));
  }, [preview]);

  const schedule = useCallback(() => {
    // Un seul aperçu par image affichée, même si plusieurs gestes bougent en même temps.
    if (frame.current === null) frame.current = requestAnimationFrame(flush);
  }, [flush]);

  const begin = useCallback(
    (kind: GestureKind, pointers: number) => {
      const current = session.current;
      const idle = !current.active.pan && !current.active.pinch && !current.active.rotation;
      if (idle) {
        const chosen = latest.current.selection;
        const under = pressed.current;
        let target: GestureTarget | null = null;
        // À deux doigts, on agit sur le calque déjà choisi : pratique pour un petit autocollant.
        if (pointers >= 2 && chosen?.kind === 'layer') target = chosen;
        else if (under && under !== 'background') target = under;
        else if (under === null && chosen?.kind === 'layer') target = chosen;
        current.target = target;
        current.tx = 0;
        current.ty = 0;
        current.scale = 1;
        current.rotation = 0;
        if (target) {
          const same =
            chosen?.kind === target.kind &&
            (target.kind === 'layer' ? chosen.kind === 'layer' && chosen.id === target.id : chosen.kind === 'slot' && chosen.index === target.index);
          if (!same) select(target);
          setDraggingSlot(target.kind === 'slot' ? target.index : null);
        }
      }
      current.active[kind] = true;
    },
    [select],
  );

  const end = useCallback(
    (kind: GestureKind) => {
      const current = session.current;
      if (!current.active[kind]) return;
      current.active[kind] = false;
      if (current.active.pan || current.active.pinch || current.active.rotation) return;
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
      if (current.target) {
        flush();
        commitPreview();
        lastDragEnd.current = Date.now();
      }
      current.target = null;
      pressed.current = null;
      setDraggingSlot(null);
    },
    [commitPreview, flush],
  );

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const enabled = side === 'front';
  const pan = usePanGesture({
    enabled,
    disableReanimated: true,
    minDistance: 6,
    maxPointers: 2,
    onActivate: (event) => begin('pan', event.numberOfPointers),
    onUpdate: (event) => {
      session.current.tx = event.translationX;
      session.current.ty = event.translationY;
      schedule();
    },
    onDeactivate: () => end('pan'),
    onFinalize: () => end('pan'),
  });
  const pinch = usePinchGesture({
    enabled,
    disableReanimated: true,
    onActivate: (event) => begin('pinch', event.numberOfPointers),
    onUpdate: (event) => {
      if (Number.isFinite(event.scale) && event.scale > 0) session.current.scale = event.scale;
      schedule();
    },
    onDeactivate: () => end('pinch'),
    onFinalize: () => end('pinch'),
  });
  const rotation = useRotationGesture({
    enabled,
    disableReanimated: true,
    onActivate: (event) => begin('rotation', event.numberOfPointers),
    onUpdate: (event) => {
      if (Number.isFinite(event.rotation)) session.current.rotation = (event.rotation * 180) / Math.PI;
      schedule();
    },
    onDeactivate: () => end('rotation'),
    onFinalize: () => end('rotation'),
  });
  const gesture = useSimultaneousGestures(pan, pinch, rotation);

  // --- Touchers -------------------------------------------------------------------
  const justDragged = () => Date.now() - lastDragEnd.current < CLICK_AFTER_DRAG_MS;
  const onLayerPressIn = useCallback((id: string) => {
    pressed.current = { kind: 'layer', id };
  }, []);
  const onSlotPressIn = useCallback((index: number) => {
    pressed.current = { kind: 'slot', index };
  }, []);
  const onBackgroundPressIn = useCallback(() => {
    pressed.current = 'background';
  }, []);
  const onLayerPress = useCallback(
    (id: string) => {
      pressed.current = null;
      if (!justDragged()) select({ kind: 'layer', id });
    },
    [select],
  );
  const onSlotPress = useCallback(
    (index: number) => {
      pressed.current = null;
      if (justDragged()) return;
      select({ kind: 'slot', index });
      onSlotChosen?.(index);
    },
    [select, onSlotChosen],
  );
  const onBackgroundPress = useCallback(() => {
    pressed.current = null;
    if (!justDragged()) select(null);
  }, [select]);

  const ready = card.width > 0;
  const zone = side === 'back' ? TOOL_ZONES[editor.tool as BackTool] ?? null : null;

  return (
    <View
      style={[styles.area, { backgroundColor: theme.colors.surfaceAlt }]}
      onLayout={onLayout}
      accessibilityLabel={t('postcards.editor.canvas')}
      testID="postcard-canvas">
      {ready ? (
        <View style={[styles.shadow, { width: card.width, height: card.height, borderRadius: card.unit * 0.028 }]}>
          {side === 'front' ? (
            <GestureDetector gesture={gesture} touchAction="none" userSelect="none">
              <View collapsable={false} style={{ width: card.width, height: card.height }}>
                <PostcardFront
                  design={design}
                  width={card.width}
                  mode="edit"
                  fastSlot={draggingSlot}
                  selectedLayerId={selection?.kind === 'layer' ? selection.id : null}
                  selectedSlot={selection?.kind === 'slot' ? selection.index : null}
                  onLayerPress={onLayerPress}
                  onLayerPressIn={onLayerPressIn}
                  onSlotPress={onSlotPress}
                  onSlotPressIn={onSlotPressIn}
                  onBackgroundPress={onBackgroundPress}
                  onBackgroundPressIn={onBackgroundPressIn}
                  testID="postcard-front"
                />
              </View>
            </GestureDetector>
          ) : (
            <PostcardBack
              design={design}
              width={card.width}
              mode="edit"
              selectedZone={zone}
              onZonePress={editor.openZone}
              testID="postcard-back"
            />
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  shadow: { boxShadow: `0px 4px 14px ${CARD_MATERIALS.shadow}` },
});
