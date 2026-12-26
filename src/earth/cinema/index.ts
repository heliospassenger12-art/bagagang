import type { CinemaCommand } from './protocol';
import { canDrawCinema, createCinema, type Cinema, type CinemaSetup } from './show';

/** Point d'entrée de `public/earth/cinema.js` : le site l'appelle par `window.BagaCinema`. */
Object.assign(window, { BagaCinema: { createCinema, canDrawCinema } });

/** La page de l'app iPhone (`scripts/earth/cinema.html`) : mêmes échanges que la page de la carte (`../index.ts`). */
type PageOrder = { create: Pick<CinemaSetup, 'version' | 'options'> } | { send: CinemaCommand };
type Bridge = { postMessage(text: string): void };

function startPage(box: HTMLElement) {
  const bridge = (window as unknown as { ReactNativeWebView?: Bridge }).ReactNativeWebView;
  if (!bridge) return;
  const tell = (event: unknown) => bridge.postMessage(JSON.stringify(event));
  const assets = new URL('.', location.href).href.replace(/\/$/, '');
  let cinema: Cinema | null = null;
  const page = (order: PageOrder) => {
    if ('send' in order) return cinema?.send(order.send);
    cinema?.destroy();
    cinema = createCinema(box, { assets, ...order.create }, tell);
  };
  Object.assign(window, { cinemaPage: page });
  window.addEventListener('resize', () => cinema?.resize());
  tell({ type: 'page', works: canDrawCinema() });
}

const box = document.getElementById('cinema-page');
if (box) startPage(box);
