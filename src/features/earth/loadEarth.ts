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

/** Un moteur du dossier `public/earth/`, chargé une seule fois ; sans réseau, on pourra réessayer. */
export function engineLoader<Engine>(file: string, name: string): () => Promise<Engine> {
  let engine: Promise<Engine> | null = null;
  return () => {
    engine ??= new Promise<Engine>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${earthFolder()}/${file}?v=${EARTH_VERSION}`;
      script.onload = () => {
        const loaded = (window as unknown as Record<string, Engine | undefined>)[name];
        if (loaded) resolve(loaded);
        else reject(new Error(`${file}: moteur absent`));
      };
      script.onerror = () => {
        engine = null;
        script.remove();
        reject(new Error(`${file}: moteur non chargé`));
      };
      document.head.appendChild(script);
    });
    return engine;
  };
}

/** Charge le moteur de la Terre à la première carte affichée (jamais à l'ouverture de l'app). */
export const loadEarth = engineLoader<EarthEngine>('earth.js', 'BagaEarth');

let works: boolean | null = null;

/** Ce navigateur sait-il dessiner en 3D ? (vérifié une fois) */
export function earthWorks(loaded: EarthEngine): boolean {
  works ??= loaded.canDrawEarth();
  return works;
}
