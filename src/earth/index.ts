import { canDrawEarth, createEarth, type Earth, type EarthSetup } from './engine';
import type { EarthCommand } from './protocol';

/** Point d'entrée du fichier `public/earth/earth.js` : le site l'appelle par `window.BagaEarth`. */
Object.assign(window, { BagaEarth: { createEarth, canDrawEarth } });

/**
 * La page de l'app iPhone (`scripts/earth/page.html`), ouverte dans une vue web : elle ne contient que
 * la carte et tout son code. L'app envoie ses ordres par `window.earthPage(...)`, la page répond par des messages.
 */
type PageOrder = { create: Pick<EarthSetup, 'version' | 'camera' | 'frame' | 'options'> } | { send: EarthCommand };
type Bridge = { postMessage(text: string): void };

/** Adresse d'une tâche de fond dont le code est écrit dans la page. */
function workerInPage(id: string): string {
  return URL.createObjectURL(new Blob([document.getElementById(id)?.textContent ?? ''], { type: 'text/javascript' }));
}

function startPage(stage: HTMLElement) {
  const bridge = (window as unknown as { ReactNativeWebView?: Bridge }).ReactNativeWebView;
  if (!bridge) return;
  const tell = (event: unknown) => bridge.postMessage(JSON.stringify(event));
  const assets = new URL('.', location.href).href.replace(/\/$/, '');
  const workers = { map: workerInPage('map-worker'), city: workerInPage('city-worker') };
  let earth: Earth | null = null;
  const page = (order: PageOrder) => {
    if ('send' in order) return earth?.send(order.send);
    earth?.destroy();
    earth = createEarth(stage, { assets, workers, ...order.create }, tell);
  };
  Object.assign(window, { earthPage: page });
  window.addEventListener('resize', () => earth?.resize());
  tell({ type: 'page', works: canDrawEarth() });
}

const stage = document.getElementById('earth-page');
if (stage) startPage(stage);
