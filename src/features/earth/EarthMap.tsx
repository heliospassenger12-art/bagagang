import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import type { EarthCamera, EarthCommand, EarthEvent } from '@/earth/protocol';

import type { EarthMapHandle, EarthMapProps } from './earthMapTypes';
import { EarthPoster } from './EarthPoster';
import { passEvent, pictureOrder, STILL, useEarthSettings, useSettingsSync } from './earthSettings';
import { useEarthLife } from './useEarthLife';

import build from '../../../public/earth/version.json';

/** La page de la carte, hébergée avec le site : la même Terre sur iPhone et dans un navigateur. */
const SITE = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
const FOLDER = SITE ? `${SITE}/earth/` : null;

type PageNews = EarthEvent | { type: 'page'; works: boolean };

/** La Terre en 3D sur le téléphone : une vue web qui n'ouvre QUE cette page (jumeau : `EarthMap.web.tsx`). */
export const EarthMap = forwardRef<EarthMapHandle, EarthMapProps>(function EarthMap(props, ref) {
  const { initial, frame, fallback, poster = 'plain', onFallback, style, testID } = props;
  const web = useRef<WebView<object>>(null);
  const alive = useRef(false);
  const camera = useRef<Required<EarthCamera> | null>(null);
  const waiting = useRef<EarthCommand[]>([]);
  const settings = useEarthSettings(props);
  const latest = useRef({ props, settings });
  useEffect(() => {
    latest.current = { props, settings };
  });

  const order = useCallback((value: object) => web.current?.injectJavaScript(`window.earthPage&&window.earthPage(${JSON.stringify(value)});true;`), []);
  const send = useCallback(
    (command: EarthCommand) => {
      if (alive.current) order({ send: command });
      else if (command.type === 'fly' || command.type === 'fit') waiting.current = [command];
    },
    [order],
  );
  const { awake, ready, still, failed, onPicture, onReady, onBroken } = useEarthLife(() => send({ type: 'snapshot', key: STILL }));
  const unavailable = failed || !FOLDER;

  useSettingsSync(settings, send);
  useImperativeHandle(
    ref,
    () => ({
      fly: (to, how) => send({ type: 'fly', camera: to, ...how }),
      fit: (points, ms) => send({ type: 'fit', ...points, ms }),
      zoomBy: (factor) => send({ type: 'zoomBy', factor }),
      tilt: (pitch) => send({ type: 'tilt', pitch }),
      follow: (id, view) => send({ type: 'follow', id, ...view }),
      camera: () => camera.current,
    }),
    [send],
  );

  const hear = useCallback(
    ({ nativeEvent }: WebViewMessageEvent) => {
      let news: PageNews;
      try {
        news = JSON.parse(nativeEvent.data) as PageNews;
      } catch {
        return;
      }
      if (news.type === 'page') {
        if (!news.works) {
          onBroken('webgl');
          return;
        }
        const { settings: options, props: now } = latest.current;
        const back = camera.current;
        order({ create: { camera: back ?? now.initial, frame: back ? undefined : now.frame, options } });
        alive.current = true;
        for (const command of waiting.current) order({ send: command });
        waiting.current = [];
        return;
      }
      if (news.type === 'camera') camera.current = news.camera;
      if (news.type === 'ready') {
        onReady();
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

  if (unavailable) return <View style={style}>{fallback}</View>;
  return (
    <View style={[styles.box, style]} testID={testID} aria-busy={!ready}>
      {ready && !still ? null : <EarthPoster kind={poster} theme={settings.theme ?? 'day'} padding={settings.padding} still={still} />}
      {awake ? (
        <WebView<object>
          ref={web}
          source={{ uri: `${FOLDER}index.html?v=${build.sources}` }}
          style={[StyleSheet.absoluteFill, styles.clear]}
          onMessage={hear}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          textInteractionEnabled={false}
          allowsLinkPreview={false}
          setSupportMultipleWindows={false}
          onError={() => onBroken('network')}
          onHttpError={() => onBroken('network')}
          // L'iPhone a fermé la page pour reprendre de la mémoire : on la rouvre au même endroit.
          onContentProcessDidTerminate={() => {
            alive.current = false;
            web.current?.reload();
          }}
          // Un lien des crédits s'ouvre dans Safari, jamais à la place de la carte.
          onShouldStartLoadWithRequest={({ url }) => {
            if (FOLDER && url.startsWith(FOLDER)) return true;
            if (url.startsWith('https://')) Linking.openURL(url).catch(() => undefined);
            return url === 'about:blank';
          }}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({ box: { overflow: 'hidden' }, clear: { backgroundColor: 'transparent' } });
