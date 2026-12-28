import { Asset } from 'expo-asset';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { useBarColor } from '@/ui/barColor';
import { brand } from '@/ui/brand';

import { LaunchAnimation } from './LaunchAnimation';
import type { LaunchVideoProps } from './LaunchVideo';

/**
 * Jumeau web de `LaunchVideo` : la balise vidéo du navigateur, directement. Safari sur iPhone ne lance une vidéo tout
 * seul que si elle est muette et « dans la page » DÈS sa création ; le lecteur d'Expo règle cela trop tard pour lui.
 */
const SOURCE = require('@/assets/videos/ouverture.mp4') as number;
/**
 * Le même film en image animée (commande dans `docs/kling-ouverture/CONSIGNES.md`). L'iPhone en économie d'énergie refuse toute vidéo
 * qui part seule, jamais une image : on voit toujours la dernière ouverture, pas une ancienne.
 */
const FILM = require('@/assets/videos/ouverture.webp') as number;
const FILM_MS = 2980;

const START_LIMIT = 3000;
const HARD_LIMIT = 6000;
const EXIT_MS = 260;

function Video({ onDone, onFail }: LaunchVideoProps & { onFail: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const started = useRef(false);
  const left = useRef(false);
  const node = useRef<HTMLVideoElement | null>(null);

  const finish = useCallback(() => {
    if (left.current) return;
    left.current = true;
    setLeaving(true);
    setTimeout(onDone, EXIT_MS);
  }, [onDone]);

  useEffect(() => {
    const video = node.current;
    if (video) {
      // React ne pose pas l'attribut « muted » : Safari le veut dans la balise elle-même.
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      // Lecture refusée (économie d'énergie de l'iPhone…) : le même film, en image animée.
      video.play().catch(() => {
        if (!started.current && !left.current) onFail();
      });
    }
    const slow = setTimeout(() => {
      if (!started.current && !left.current) onFail();
    }, START_LIMIT);
    const hard = setTimeout(finish, HARD_LIMIT);
    return () => {
      clearTimeout(slow);
      clearTimeout(hard);
    };
  }, [finish, onFail]);

  return (
    <div
      data-testid="launch-video"
      role="button"
      aria-label={brand.name}
      onClick={finish}
      style={{ ...back, opacity: leaving ? 0 : 1, transition: `opacity ${EXIT_MS}ms` }}>
      <video
        ref={node}
        src={Asset.fromModule(SOURCE).uri}
        autoPlay
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        onPlaying={() => {
          started.current = true;
        }}
        onEnded={finish}
        onError={() => {
          if (!left.current) onFail();
        }}
        style={fill}
      />
    </div>
  );
}

/** Le film en image animée. Pas arrivé à temps : on ouvre l'app, sans rien d'autre. */
function Film({ onDone }: LaunchVideoProps) {
  const [leaving, setLeaving] = useState(false);
  const left = useRef(false);
  const end = useRef<ReturnType<typeof setTimeout>>(undefined);
  const finish = useCallback(() => {
    if (left.current) return;
    left.current = true;
    clearTimeout(end.current);
    setLeaving(true);
    setTimeout(onDone, EXIT_MS);
  }, [onDone]);
  useEffect(() => {
    end.current = setTimeout(finish, START_LIMIT);
    return () => clearTimeout(end.current);
  }, [finish]);
  return (
    <div data-testid="launch-film" role="button" aria-label={brand.name} onClick={finish} style={{ ...back, opacity: leaving ? 0 : 1, transition: `opacity ${EXIT_MS}ms` }}>
      <img
        src={Asset.fromModule(FILM).uri}
        alt=""
        onLoad={() => {
          clearTimeout(end.current);
          end.current = setTimeout(finish, FILM_MS);
        }}
        onError={finish}
        style={fill}
      />
    </div>
  );
}

export function LaunchVideo({ onDone }: LaunchVideoProps) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  useBarColor(reduced ? brand.colors.lagon : brand.colors.creme, true);
  if (reduced) return <LaunchAnimation onDone={onDone} />;
  if (failed) return <Film onDone={onDone} />;
  return <Video onDone={onDone} onFail={fail} />;
}

const back: CSSProperties = { position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: brand.colors.creme, cursor: 'pointer' };
const fill: CSSProperties = { width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none', display: 'block' };
