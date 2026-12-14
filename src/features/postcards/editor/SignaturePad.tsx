import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { strokePath } from '@/domain/postcardEdit';
import { t } from '@/i18n';
import { Text } from '@/ui';

export interface SignaturePadProps {
  /** Traits déjà enregistrés (fractions de la zone). */
  strokes: readonly (readonly number[])[];
  color: string;
  /** Épaisseur du stylo, en fraction de la largeur de cette zone. */
  penRatio: number;
  /** Largeur divisée par hauteur : la même forme que la zone de signature de la carte. */
  aspect: number;
  /** Couleur du papier de la carte et couleur de ses traits imprimés. */
  paper: string;
  lineColor: string;
  /** Appelé quand le doigt se lève, avec le trait dessiné (`x, y, x, y…` en fractions). */
  onStroke: (points: number[]) => void;
  disabled?: boolean;
  testID?: string;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Zone où l'on signe avec le doigt. Elle prend toute la place de son parent en gardant la forme
 * de la zone de signature de la carte : ce que l'on dessine ici arrive tel quel sur le verso.
 */
export function SignaturePad({ strokes, color, penRatio, aspect, paper, lineColor, onStroke, disabled = false, testID }: SignaturePadProps) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  // Trait en cours : gardé dans une référence (pour ne rien perdre) et recopié pour l'affichage.
  const points = useRef<number[]>([]);
  const [live, setLive] = useState<number[]>([]);

  const width = Math.max(0, Math.min(box.width, box.height * aspect));
  const height = aspect > 0 ? width / aspect : 0;
  const penWidth = Math.max(1, penRatio * width);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width: w, height: h } = event.nativeEvent.layout;
    setBox((current) => (current.width === w && current.height === h ? current : { width: w, height: h }));
  };

  const add = (event: GestureResponderEvent) => {
    if (!(width > 0) || !(height > 0)) return;
    const { locationX, locationY } = event.nativeEvent;
    if (!Number.isFinite(locationX) || !Number.isFinite(locationY)) return;
    points.current.push(clamp01(locationX / width), clamp01(locationY / height));
    setLive([...points.current]);
  };

  const start = (event: GestureResponderEvent) => {
    points.current = [];
    add(event);
  };

  const finish = () => {
    const stroke = points.current;
    points.current = [];
    setLive([]);
    if (stroke.length >= 2) onStroke(stroke);
  };

  const empty = strokes.length === 0 && live.length === 0;

  return (
    <View style={styles.fill} onLayout={onLayout}>
      {width > 0 ? (
        <View
          style={[styles.pad, { width, height, backgroundColor: paper, borderColor: lineColor }]}
          onStartShouldSetResponder={() => !disabled}
          onMoveShouldSetResponder={() => !disabled}
          onResponderTerminationRequest={() => false}
          onResponderGrant={start}
          onResponderMove={add}
          onResponderRelease={finish}
          onResponderTerminate={finish}
          accessible
          accessibilityLabel={t('postcards.editor.signature.pad')}
          testID={testID}>
          {/* Les dessins ne captent pas le doigt : la position lue est toujours celle dans la zone. */}
          <Svg width={width} height={height} style={[StyleSheet.absoluteFill, styles.inert]}>
            {strokes.map((stroke, index) => (
              <Path
                key={index}
                d={strokePath(stroke, width, height)}
                stroke={color}
                strokeWidth={penWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
            {live.length >= 2 ? (
              <Path d={strokePath(live, width, height)} stroke={color} strokeWidth={penWidth} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            ) : null}
          </Svg>
          {empty ? (
            <View style={[StyleSheet.absoluteFill, styles.hint, styles.inert]}>
              <Text variant="footnote" style={{ color: lineColor }}>
                {t('postcards.editor.signature.hint')}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  pad: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, overflow: 'hidden' },
  hint: { alignItems: 'center', justifyContent: 'center' },
  inert: { pointerEvents: 'none' },
});
