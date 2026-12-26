import { canDrawEarth, createEarth, type Earth, type EarthSetup } from './engine';
import type { EarthCommand } from './protocol';

/** Point d'entrée du fichier `public/earth/earth.js` : l'app l'appelle par `window.BagaEarth`. */
Object.assign(window, { BagaEarth: { createEarth, canDrawEarth } });

/**
 * La page `public/earth/index.html`, ouverte par l'app iPhone dans une vue web : elle ne contient
 * que la carte. L'app envoie ses ordres par `window.earthPage(...)`, la page répond par des messages.
 */
type PageOrder = { create: Pick<EarthSetup, 'camera' | 'frame' | 'options'> } | { send: EarthCommand };
type Bridge = { postMessage(text: string): void };

function startPage(stage: HTMLElement) {
  const bridge = (window as unknown as { ReactNativeWebView?: Bridge }).ReactNativeWebView;
  if (!bridge) return;
  const tell = (event: unknown) => bridge.postMessage(JSON.stringify(event));
  const folder = new URL('.', location.href).href.replace(/\/$/, '');
  const version = new URLSearchParams(location.search).get('v') ?? undefined;
  let earth: Earth | null = null;
  const page = (order: PageOrder) => {
    if ('send' in order) return earth?.send(order.send);
    earth?.destroy();
    earth = createEarth(stage, { assets: folder, version, ...order.create }, tell);
  };
  Object.assign(window, { earthPage: page });
  window.addEventListener('resize', () => earth?.resize());
  tell({ type: 'page', works: canDrawEarth() });
}

const stage = document.getElementById('earth-page');
if (stage) startPage(stage);
