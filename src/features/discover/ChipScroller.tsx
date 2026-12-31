import { Children, useEffect, useRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, type ScrollViewInstance } from 'react-native';

import { useTheme } from '@/ui';

export interface ChipScrollerProps {
  children: ReactNode;
  accessibilityLabel: string;
  /** Rang de la pastille choisie : amenée à l'écran si elle n'y est pas (« 19:30 » est loin de « 08:00 »). */
  selectedIndex?: number;
  testID?: string;
}

/** Rangée de pastilles qui défile de bord à bord (sort des marges de l'écran). */
export function ChipScroller({ children, accessibilityLabel, selectedIndex = -1, testID }: ChipScrollerProps) {
  const { spacing } = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const seen = useRef({ content: 0, frame: 0, x: 0 });
  const count = Children.toArray(children).length;
  const edge = spacing.lg;

  const reveal = () => {
    const { content, frame, x } = seen.current;
    if (selectedIndex < 0 || count === 0 || content === 0 || frame === 0) return;
    // Pastilles de largeurs voisines (des heures, des jours) : sa place se déduit de son rang.
    const width = (content - 2 * edge) / count;
    const left = edge + width * selectedIndex;
    // Déjà visible : rien ne bouge sous le doigt.
    if (left >= x && left + width <= x + frame) return;
    scroller.current?.scrollTo({ x: Math.max(0, left - (frame - width) / 2), animated: false });
  };
  useEffect(() => {
    reveal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIndex, count]);

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityLabel={accessibilityLabel}
      onLayout={({ nativeEvent }) => {
        seen.current.frame = nativeEvent.layout.width;
        reveal();
      }}
      onContentSizeChange={(width) => {
        seen.current.content = width;
        reveal();
      }}
      onScroll={({ nativeEvent }) => {
        seen.current.x = nativeEvent.contentOffset.x;
      }}
      scrollEventThrottle={64}
      style={{ marginHorizontal: -edge }}
      contentContainerStyle={[styles.content, { paddingHorizontal: edge, gap: spacing.sm, paddingVertical: 2 }]}
      testID={testID}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center' },
});
