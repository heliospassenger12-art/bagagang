import { useCallback, useRef, type ComponentRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { revealOffset } from './revealOffset';
import { useSafeInsets } from './useSafeInsets';

type Box = ComponentRef<typeof View>;

/**
 * Amène à l'écran ce qu'un toucher vient de changer plus bas (la question d'une étape) : sans cela, le toucher semble ne rien faire.
 * La page descend juste ce qu'il faut. `frame` se pose sur la vue qui entoure le `ScrollView` (elle s'arrête au-dessus des onglets).
 */
export function useReveal(margin: number) {
  const scroller = useRef<ScrollViewInstance>(null);
  const frame = useRef<Box>(null);
  const offset = useRef(0);
  const reduced = useReducedMotion();
  const insets = useSafeInsets();
  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  }, []);
  const reveal = useCallback(
    (element: Box | null) => {
      frame.current?.measureInWindow((_left, top, _width, tall) => {
        element?.measureInWindow((_x, y, _w, height) => {
          const next = revealOffset(offset.current, { top: top + insets.top, bottom: top + tall }, { top: y, bottom: y + height }, margin);
          if (next !== null) scroller.current?.scrollTo({ y: next, animated: !reduced });
        });
      });
    },
    [insets.top, margin, reduced],
  );
  return { scroller, frame, onScroll, reveal };
}
