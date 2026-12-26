import { forwardRef, useEffect, useImperativeHandle, useRef, type ComponentRef } from 'react';
import { View } from 'react-native';

import type { Cinema, canDrawCinema, createCinema } from '@/earth/cinema/show';
import { EARTH_VERSION, earthFolder, engineLoader } from '@/features/earth/loadEarth';

import { cinemaChange, type CinemaHandle, type CinemaViewProps } from './cinemaTypes';

interface CinemaEngine {
  createCinema: typeof createCinema;
  canDrawCinema: typeof canDrawCinema;
}

const loadCinema = engineLoader<CinemaEngine>('cinema.js', 'BagaCinema');

/** La vue « À bord » dans une page du site (jumeau du téléphone : `CinemaView.tsx`). */
export const CinemaView = forwardRef<CinemaHandle, CinemaViewProps>(function CinemaView({ options, onReady, onFailed, onTouched, style }, ref) {
  const box = useRef<ComponentRef<typeof View>>(null);
  const cinema = useRef<Cinema | null>(null);
  const sent = useRef(options);
  const latest = useRef({ options, onReady, onFailed, onTouched });
  useEffect(() => {
    latest.current = { options, onReady, onFailed, onTouched };
  });
  useImperativeHandle(ref, () => ({ turn: (by, closer) => cinema.current?.send({ type: 'turn', by, closer }) }), []);

  useEffect(() => {
    let gone = false;
    let watcher: ResizeObserver | null = null;
    loadCinema().then(
      (engine) => {
        const place = box.current as unknown as HTMLElement | null;
        if (gone || !place) return;
        if (!engine.canDrawCinema()) return latest.current.onFailed();
        sent.current = latest.current.options;
        const opened = engine.createCinema(place, { assets: earthFolder(), version: EARTH_VERSION, options: sent.current }, (event) => {
          if (gone) return;
          if (event.type === 'ready') latest.current.onReady();
          else if (event.type === 'touched') latest.current.onTouched();
          else latest.current.onFailed();
        });
        cinema.current = opened;
        watcher = new ResizeObserver(() => opened.resize());
        watcher.observe(place);
      },
      () => !gone && latest.current.onFailed(),
    );
    return () => {
      gone = true;
      watcher?.disconnect();
      cinema.current?.destroy();
      cinema.current = null;
    };
  }, []);

  useEffect(() => {
    const change = cinema.current ? cinemaChange(sent.current, options) : null;
    if (!change) return;
    sent.current = options;
    cinema.current?.send({ type: 'set', options: change });
  }, [options]);

  return <View ref={box} style={style} />;
});
