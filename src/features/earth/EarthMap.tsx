import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { isCreditLink } from '@/earth/creditLinks';
import type { EarthCamera, EarthCommand } from '@/earth/protocol';
import { loadEarthPage } from '@/services/earthPage';

import type { EarthMapHandle, EarthMapProps } from './earthMapTypes';
import { EarthPoster } from './EarthPoster';
import { passEvent, pictureOrder, STILL, useEarthSettings, useSettingsSync } from './earthSettings';
import { followAfter, openingOrders } from './followAfter';
import { readPageNews } from './pageNews';
import { useEarthLife } from './useEarthLife';

import build from '../../../public/earth/version.json';

/** Les images et les polices de la carte viennent du site ; son code, lui, est dans l'app (`loadEarthPage`). */
const SITE = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
const FOLDER = SITE?.startsWith('https://') ? `${SITE}/earth/` : null;

/** La Terre en 3D sur le téléphone : une vue web qui n'ouvre QUE la page rangée dans l'app (jumeau : `EarthMap.web.tsx`). */
export const EarthMap = forwardRef<EarthMapHandle, EarthMapProps>(function EarthMap(props, ref) {
  const { initial, frame, fallback, poster = 'plain', onFallback, style, testID } = props;
  const web = useRef<WebView<object>>(null);
  const alive = useRef(false);
  const camera = useRef<Required<EarthCamera> | null>(null);
  const waiting = useRef<EarthCommand[]>([]);
  /** Le véhicule ou le voyageur suivi, à reprendre si la carte est rouverte. */
  const follow = useRef<EarthCommand | null>(null);
  /** Une page fermée par l'iPhone ne se recharge pas (elle vient de l'app, pas d'une adresse) : on en ouvre une neuve. */
  const [turn, setTurn] = useState(0);
  const settings = useEarthSettings(props);
  const latest = useRef({ props, settings });
  useEffect(() => {
    latest.current = { props, settings };
  });

  const order = useCallback((value: object) => web.current?.injectJavaScript(`window.earthPage&&window.earthPage(${JSON.stringify(value)});true;`), []);
  const send = useCallback(
    (command: EarthCommand) => {
      follow.current = followAfter(follow.current, command);
      if (alive.current) order({ send: command });
      else if (command.type === 'fly' || command.type === 'fit') waiting.current = [command];
    },
    [order],
  );
  const { awake, ready, still, failed, onPicture, onReady, onBroken } = useEarthLife(() => send({ type: 'snapshot', key: STILL }));
  const unavailable = failed || !FOLDER;
  const [page, setPage] = useState<string | null>(null);
  useEffect(() => {
    if (page !== null || unavailable) return undefined;
    let gone = false;
    loadEarthPage().then(
      (html) => {
        if (!gone) setPage(html);
      },
      () => {
        if (!gone) onBroken('script');
      },
    );
    return () => {
      gone = true;
    };
  }, [page, unavailable, onBroken]);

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

  const hear = useCallback(
    ({ nativeEvent }: WebViewMessageEvent) => {
      const news = readPageNews(nativeEvent.data);
      if (!news) return;
      if (news.type === 'page') {
        if (!news.works) {
          onBroken('webgl');
          return;
        }
        const { settings: options, props: now } = latest.current;
        const back = camera.current;
        order({ create: { version: build.sources, camera: back ?? now.initial, frame: back ? undefined : now.frame, options } });
        alive.current = true;
        for (const command of openingOrders(waiting.current, follow.current)) order({ send: command });
        waiting.current = [];
        return;
      }
      if (news.type === 'camera') {
        camera.current = news.camera;
        if (news.byUser) follow.current = null;
      }
      if (news.type === 'ready') {
        onReady();
        latest.current.props.onReady?.();
        if (follow.current?.type === 'follow') send(follow.current);
        const next = pictureOrder(latest.current.props);
        if (next) send(next);
      } else if (news.type === 'snapshot' && news.key === STILL) onPicture(news.data);
      else if (news.type === 'failed') onBroken(news.reason);
      else passEvent(news, latest.current.props);
    },
    [onBroken, onPicture, onReady, order, send],
  );

  useEffect(() => {
    if (!awake || unavailable) alive.current = false;
  }, [awake, unavailable]);
  useEffect(() => {
    if (!alive.current) camera.current = null;
  }, [initial, frame]);
  useEffect(() => onFallback?.(unavailable), [unavailable, onFallback]);

  // Le téléphone a fermé la page pour reprendre de la mémoire : on la rouvre au même endroit.
  const reopen = () => {
    alive.current = false;
    setTurn((n) => n + 1);
  };

  if (unavailable) return <View style={style}>{fallback}</View>;
  return (
    <View style={[styles.box, style]} testID={testID} aria-busy={!ready}>
      {ready && !still ? null : <EarthPoster kind={poster} theme={settings.theme ?? 'day'} padding={settings.padding} still={still} />}
      {awake && page !== null ? (
        <WebView<object>
          key={turn}
          ref={web}
          source={{ html: page, baseUrl: FOLDER }}
          style={[StyleSheet.absoluteFill, styles.clear]}
          onMessage={hear}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          textInteractionEnabled={false}
          allowsLinkPreview={false}
          setSupportMultipleWindows={false}
          onError={() => onBroken('script')}
          onContentProcessDidTerminate={reopen}
          onRenderProcessGone={reopen}
          // Rien d'autre ne s'ouvre ici. Un lien des crédits, et lui seul, s'ouvre dans Safari.
          onShouldStartLoadWithRequest={({ url }) => {
            if (isCreditLink(url)) Linking.openURL(url).catch(() => undefined);
            return url === FOLDER || url === 'about:blank';
          }}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({ box: { overflow: 'hidden' }, clear: { backgroundColor: 'transparent' } });
