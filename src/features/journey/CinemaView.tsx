import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import type { CinemaCommand } from '@/earth/cinema/protocol';
import { EARTH_SITE } from '@/features/earth/earthSite';
import { loadCinemaPage } from '@/services/earthPage';

import { readCinemaNews } from './cinemaNews';
import { cinemaChange, type CinemaHandle, type CinemaViewProps } from './cinemaTypes';

import build from '../../../public/earth/version.json';

/** Le téléphone peut fermer la page pour reprendre de la mémoire : on la rouvre, mais pas sans fin. */
const MOST_TURNS = 2;

/** La vue « À bord » sur le téléphone : une vue web qui n'ouvre QUE la page rangée dans l'app (jumeau : `CinemaView.web.tsx`). */
export const CinemaView = forwardRef<CinemaHandle, CinemaViewProps>(function CinemaView({ options, onReady, onFailed, onTouched, style }, ref) {
  const web = useRef<WebView<object>>(null);
  const alive = useRef(false);
  const sent = useRef(options);
  const latest = useRef({ options, onReady, onFailed, onTouched });
  useEffect(() => {
    latest.current = { options, onReady, onFailed, onTouched };
  });
  const [page, setPage] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);

  const order = useCallback((value: object) => web.current?.injectJavaScript(`window.cinemaPage&&window.cinemaPage(${JSON.stringify(value)});true;`), []);
  const send = useCallback((command: CinemaCommand) => {
    if (alive.current) order({ send: command });
  }, [order]);
  useImperativeHandle(ref, () => ({ turn: (by, closer) => send({ type: 'turn', by, closer }) }), [send]);

  useEffect(() => {
    let gone = false;
    const fail = () => {
      if (!gone) latest.current.onFailed();
    };
    if (EARTH_SITE) loadCinemaPage().then((html) => !gone && setPage(html), fail);
    else fail();
    return () => {
      gone = true;
    };
  }, []);

  useEffect(() => {
    const change = alive.current ? cinemaChange(sent.current, options) : null;
    if (!change) return;
    sent.current = options;
    send({ type: 'set', options: change });
  }, [options, send]);

  const hear = ({ nativeEvent }: WebViewMessageEvent) => {
    const news = readCinemaNews(nativeEvent.data);
    if (news?.type === 'page') {
      if (!news.works) return onFailed();
      sent.current = latest.current.options;
      order({ create: { version: build.sources, options: sent.current } });
      alive.current = true;
    } else if (news?.type === 'ready') onReady();
    else if (news?.type === 'touched') onTouched();
    else if (news?.type === 'failed') onFailed();
  };
  const reopen = () => {
    alive.current = false;
    if (turn >= MOST_TURNS) onFailed();
    else setTurn(turn + 1);
  };

  if (page === null || !EARTH_SITE) return null;
  return (
    <WebView<object>
      key={turn}
      ref={web}
      source={{ html: page, baseUrl: EARTH_SITE }}
      style={[styles.clear, style]}
      onMessage={hear}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      textInteractionEnabled={false}
      allowsLinkPreview={false}
      setSupportMultipleWindows={false}
      onError={onFailed}
      onContentProcessDidTerminate={reopen}
      onRenderProcessGone={reopen}
      // Rien d'autre ne s'ouvre ici.
      onShouldStartLoadWithRequest={({ url }) => url === EARTH_SITE || url === 'about:blank'}
    />
  );
});

const styles = StyleSheet.create({ clear: { backgroundColor: 'transparent' } });
