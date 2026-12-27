import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Earth } from '@/earth/engine';
import type { EarthCamera, EarthCommand, EarthEvent } from '@/earth/protocol';

import type { EarthMapHandle, EarthMapProps } from './earthMapTypes';
import { EarthPoster } from './EarthPoster';
import { passEvent, pictureOrder, STILL, useEarthSettings, useSettingsSync } from './earthSettings';
import { followAfter, openingOrders } from './followAfter';
import { EARTH_VERSION, earthFolder, earthWorks, loadEarth } from './loadEarth';
import { useEarthLife } from './useEarthLife';

/** La Terre en 3D dans une page du site (jumeau du téléphone : `EarthMap.tsx`). */
export const EarthMap = forwardRef<EarthMapHandle, EarthMapProps>(function EarthMap(props, ref) {
  const { initial, frame, fallback, poster = 'plain', onFallback, style, testID } = props;
  const stage = useRef<ComponentRef<typeof View>>(null);
  const earth = useRef<Earth | null>(null);
  const camera = useRef<Required<EarthCamera> | null>(null);
  /** Ordres donnés avant que la carte soit ouverte. */
  const waiting = useRef<EarthCommand[]>([]);
  /** Le véhicule ou le voyageur suivi, à reprendre si la carte est rouverte. */
  const follow = useRef<EarthCommand | null>(null);
  const settings = useEarthSettings(props);
  const latest = useRef({ props, settings });
  useEffect(() => {
    latest.current = { props, settings };
  });

  const send = useCallback((command: EarthCommand) => {
    follow.current = followAfter(follow.current, command);
    if (earth.current) earth.current.send(command);
    else if (command.type === 'fly' || command.type === 'fit') waiting.current = [command];
  }, []);
  const { awake, ready, still, failed, onPicture, onReady, onBroken } = useEarthLife(() => send({ type: 'snapshot', key: STILL }), props.resting);
  const open = awake && !failed;

  useSettingsSync(settings, send);
  useImperativeHandle(
    ref,
    () => ({
      fly: (to, how) => send({ type: 'fly', camera: to, ...how }),
      fit: (points, ms) => send({ type: 'fit', ...points, ms }),
      zoomBy: (factor) => send({ type: 'zoomBy', factor }),
      tilt: (pitch) => send({ type: 'tilt', pitch }),
      follow: (id, view) => send({ type: 'follow', id, ...view }),
      ride: (id) => send({ type: 'ride', id }),
      camera: () => camera.current,
    }),
    [send],
  );

  useEffect(() => {
    if (!open) return undefined;
    let gone = false;
    let watcher: ResizeObserver | null = null;
    const hear = (event: EarthEvent) => {
      if (gone) return;
      if (event.type === 'camera') {
        camera.current = event.camera;
        if (event.byUser) follow.current = null;
      }
      if (event.type === 'ready') {
        onReady();
        latest.current.props.onReady?.();
        if (follow.current?.type === 'follow') send(follow.current);
        const order = pictureOrder(latest.current.props);
        if (order) send(order);
      } else if (event.type === 'snapshot' && event.key === STILL) onPicture(event.data);
      else if (event.type === 'failed') onBroken(event.reason);
      else passEvent(event, latest.current.props);
    };
    loadEarth().then(
      (engine) => {
        const box = stage.current as unknown as HTMLElement | null;
        if (gone || !box) return;
        if (!earthWorks(engine)) {
          onBroken('webgl');
          return;
        }
        const { settings: options, props: now } = latest.current;
        const back = camera.current;
        const opened = engine.createEarth(
          box,
          { assets: earthFolder(), version: EARTH_VERSION, camera: back ?? now.initial, frame: back ? undefined : now.frame, options },
          hear,
        );
        earth.current = opened;
        for (const command of openingOrders(waiting.current, follow.current)) opened.send(command);
        waiting.current = [];
        watcher = new ResizeObserver(() => opened.resize());
        watcher.observe(box);
      },
      () => {
        if (!gone) onBroken('script');
      },
    );
    return () => {
      gone = true;
      watcher?.disconnect();
      earth.current?.destroy();
      earth.current = null;
    };
  }, [open, onBroken, onPicture, onReady, send]);

  // La carte n'est pas encore ouverte et l'écran change d'endroit : on s'ouvre directement au bon.
  useEffect(() => {
    if (!earth.current) camera.current = null;
  }, [initial, frame]);

  useEffect(() => onFallback?.(failed), [failed, onFallback]);

  if (failed) return <View style={style}>{fallback}</View>;
  return (
    <View style={[styles.box, style]} testID={testID} aria-busy={!ready}>
      {ready && !still ? null : <EarthPoster kind={poster} theme={settings.theme ?? 'day'} padding={settings.padding} still={still} />}
      <View ref={stage} style={StyleSheet.absoluteFill} />
    </View>
  );
});

const styles = StyleSheet.create({ box: { overflow: 'hidden' } });
