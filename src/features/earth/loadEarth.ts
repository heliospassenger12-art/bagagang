import type { createEarth } from '@/earth/engine';
import { siteUrl } from '@/services/siteUrl';

import build from '../../../public/earth/version.json';

export interface EarthEngine {
  createEarth: typeof createEarth;
  canDrawEarth: () => boolean;
}

/** Empreinte du moteur, ajoutée aux adresses : jamais un ancien fichier gardé par le navigateur. */
export const EARTH_VERSION = build.sources;
export const earthFolder = () => siteUrl('earth');

let engine: Promise<EarthEngine> | null = null;
let works: boolean | null = null;

/** Charge le moteur de la Terre à la première carte affichée (jamais à l'ouverture de l'app). */
export function loadEarth(): Promise<EarthEngine> {
  engine ??= new Promise<EarthEngine>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${earthFolder()}/earth.js?v=${EARTH_VERSION}`;
    script.onload = () => {
      const loaded = (window as unknown as { BagaEarth?: EarthEngine }).BagaEarth;
      if (loaded) resolve(loaded);
      else reject(new Error('earth: moteur absent'));
    };
    script.onerror = () => {
      // Sans réseau : on pourra réessayer.
      engine = null;
      script.remove();
      reject(new Error('earth: moteur non chargé'));
    };
    document.head.appendChild(script);
  });
  return engine;
}

/** Ce navigateur sait-il dessiner en 3D ? (vérifié une fois) */
export function earthWorks(loaded: EarthEngine): boolean {
  works ??= loaded.canDrawEarth();
  return works;
}
