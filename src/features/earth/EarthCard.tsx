import { useIsFocused } from 'expo-router';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Dimensions, Modal, StyleSheet, View } from 'react-native';

import type { EarthCamera, EarthPadding } from '@/earth/protocol';
import { t } from '@/i18n';
import { useBackCloses, useSafeInsets, useTheme } from '@/ui';
import { earthColors } from '@/ui/earthColors';

import { EarthMap } from './EarthMap';
import type { EarthMapHandle, EarthMapProps } from './earthMapTypes';
import { cornerTaken, EUROPE, holdFrame } from './frames';
import { MapBoundary } from './MapBoundary';
import { MapButtons, type MapButton } from './MapButtons';

/** Le temps que la carte en grand se referme (un téléphone n'ouvre pas une feuille pendant ce temps). */
const CLOSING_MS = 420;
/** `lazy` : la carte se charge quand son cadre est à moins de cette distance de l'écran, en points. */
const NEAR = 120;
const LOOK_MS = 350;

export interface EarthCardProps extends Omit<EarthMapProps, 'style' | 'padding' | 'gestures' | 'initial' | 'poster'> {
  height: number;
  /** Où ouvrir la carte sans `frame` (par défaut : l'Europe). */
  initial?: EarthCamera;
  /**
   * Ce que montre la carte, en un mot (« autour de Lyon, musées »). Tant qu'il ne change pas, une `frame` plus complète ne
   * reprend pas la carte à quelqu'un qui l'a déjà bougée.
   */
  about?: string;
  /** Dans une page qui défile : un doigt fait défiler, deux doigts bougent la carte. */
  shared?: boolean;
  /** Bas de page : la carte ne se charge que si l'on descend jusqu'à elle. */
  lazy?: boolean;
  /** Bouton « Carte en grand » (oui par défaut). */
  expandable?: boolean;
  /** Boutons + et − même en petit ; en grand, ils y sont toujours. */
  zoomButtons?: boolean;
  /** Bulle posée en bas de la carte. `cardWhen="wide"` : seulement en grand. */
  card?: ReactNode;
  cardWhen?: 'always' | 'wide';
  accessibilityLabel?: string;
}

/**
 * Une carte dans son cadre, au milieu d'un écran, qui s'ouvre en grand au même endroit. Une nouvelle
 * `frame` recadre en douceur ; la même ne bouge rien. Une seule carte vit à la fois (mémoire du téléphone).
 */
export const EarthCard = forwardRef<EarthMapHandle, EarthCardProps>(function EarthCard(
  {
    height, initial = EUROPE, frame: asked, about, shared = false, lazy = false, expandable = true, zoomButtons = false, card, cardWhen = 'always', accessibilityLabel,
    interactive = true, onCamera, onFallback, onHold, fallback, testID, ...map
  },
  ref,
) {
  const { colors, dark, radius, spacing } = useTheme();
  const insets = useSafeInsets();
  // Une fiche ouverte depuis la grande carte passe devant ; au retour, on retrouve la carte.
  const focused = useIsFocused();
  const inner = useRef<EarthMapHandle>(null);
  const [wide, setWide] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cardHeight, setCardHeight] = useState(0);
  /** L'endroit où la personne a mené la carte : gardé en passant du petit au grand. */
  const [spot, setSpot] = useState<EarthCamera | null>(null);
  /** Vrai si la carte n'est plus sur le dernier cadrage demandé. */
  const [moved, setMoved] = useState(false);
  const [held, setHeld] = useState({ frame: asked, asked, about });
  const next = holdFrame(held, asked, about, moved);
  if (next !== held) {
    setHeld(next);
    if (next.frame !== held.frame) setMoved(false);
  }
  const { frame } = next;
  const holder = useRef<ComponentRef<typeof View>>(null);
  const [near, setNear] = useState(!lazy);
  useEffect(() => {
    if (near) return undefined;
    const timer = setInterval(() => {
      holder.current?.measureInWindow((_x, y, _width, tall) => {
        if (tall > 0 && y < Dimensions.get('window').height + NEAR && y + tall > -NEAR) setNear(true);
      });
    }, LOOK_MS);
    return () => clearInterval(timer);
  }, [near]);

  useImperativeHandle(
    ref,
    () => ({
      fly: (camera, how) => {
        setMoved(true);
        inner.current?.fly(camera, how);
      },
      fit: (points, ms) => {
        setMoved(false);
        inner.current?.fit(points, ms);
      },
      zoomBy: (factor) => inner.current?.zoomBy(factor),
      tilt: (pitch) => inner.current?.tilt(pitch),
      follow: (id, view) => inner.current?.follow(id, view),
      ride: (id) => {
        setMoved(true);
        inner.current?.ride(id);
      },
      camera: () => inner.current?.camera() ?? null,
    }),
    [],
  );

  const framed = useRef(frame);
  useEffect(() => {
    if (framed.current === frame) return;
    framed.current = frame;
    if (frame) inner.current?.fit(frame, 800);
  }, [frame]);

  const resize = (large: boolean) => {
    setSpot(moved ? (inner.current?.camera() ?? null) : null);
    setWide(large);
  };
  useBackCloses(wide && focused, () => resize(false));

  const showsCard = !!card && !failed && (wide || cardWhen === 'always');
  const bottom = showsCard ? cardHeight + spacing.sm : 0;
  // Un repère tout en haut à droite se cacherait sous le bouton : la carte se décale.
  const aside = expandable && frame && map.pins && cornerTaken(frame, map.pins, height) ? 40 : 0;
  const padding: EarthPadding = wide ? { top: insets.top + 52, right: 0, bottom: bottom + insets.bottom, left: 0 } : { top: 0, right: aside, bottom, left: 0 };
  const zoom = (factor: number) => {
    setMoved(true);
    inner.current?.zoomBy(factor);
  };
  const zooms: MapButton[] = [
    { icon: 'add', label: t('earth.zoomIn'), onPress: () => zoom(2), testID: testID && `${testID}-zoom-in` },
    { icon: 'remove', label: t('earth.zoomOut'), onPress: () => zoom(0.5), testID: testID && `${testID}-zoom-out` },
  ];

  const content = (
    <>
      <MapBoundary fallback={fallback} onError={() => setFailed(true)}>
        <EarthMap
          {...map}
          ref={inner}
          initial={spot ?? initial}
          frame={spot ? undefined : frame}
          interactive={wide || interactive}
          gestures={shared && !wide ? 'shared' : 'full'}
          padding={padding}
          onCamera={(camera, news) => {
            if (news.byUser) setMoved(true);
            onCamera?.(camera, news);
          }}
          onHold={
            onHold &&
            ((point) => {
              if (!wide) return onHold(point);
              resize(false);
              return void setTimeout(() => onHold(point), CLOSING_MS);
            })
          }
          onFallback={(shown) => {
            setFailed(shown);
            onFallback?.(shown);
          }}
          fallback={fallback}
          // Le dessin de secours a son propre cadre et sa propre hauteur.
          style={failed ? undefined : StyleSheet.absoluteFill}
          testID={testID && `${testID}-earth`}
        />
      </MapBoundary>
      {failed && !wide ? null : (
        <View style={[styles.tools, { gap: spacing.sm, right: spacing.sm, top: spacing.sm + (wide ? insets.top : 0) }]} pointerEvents="box-none">
          {wide ? (
            <MapButtons buttons={[{ icon: 'close', label: t('earth.shrink'), onPress: () => resize(false), testID: testID && `${testID}-shrink` }]} />
          ) : expandable ? (
            <MapButtons buttons={[{ icon: 'expand', label: t('earth.expand'), onPress: () => resize(true), testID: testID && `${testID}-expand` }]} />
          ) : null}
          {!failed && (wide || zoomButtons) ? <MapButtons buttons={zooms} /> : null}
        </View>
      )}
      {showsCard ? (
        <View
          style={[styles.card, { left: spacing.sm, right: spacing.sm, bottom: spacing.sm + (wide ? insets.bottom : 0) }]}
          onLayout={(event) => setCardHeight(event.nativeEvent.layout.height)}
          pointerEvents="box-none">
          {card}
        </View>
      ) : null}
    </>
  );

  const box = [styles.box, { height, borderRadius: radius.lg, borderColor: colors.border, backgroundColor: earthColors[dark ? 'night' : 'day'].ground }];
  return (
    <View ref={holder} style={!failed || wide ? box : fallback ? undefined : styles.none} role="group" accessibilityLabel={accessibilityLabel} testID={testID}>
      {wide || !near ? null : content}
      <Modal visible={wide && focused} animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => resize(false)}>
        <View style={[styles.wide, { backgroundColor: colors.background, paddingTop: failed ? insets.top + 60 : 0 }]} testID={testID && `${testID}-wide`}>
          {wide ? content : null}
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  box: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  // Sans 3D et sans dessin de secours : le cadre disparaît, la page se referme.
  none: { display: 'none' },
  wide: { flex: 1 },
  tools: { position: 'absolute', alignItems: 'flex-end' },
  card: { position: 'absolute' },
});
