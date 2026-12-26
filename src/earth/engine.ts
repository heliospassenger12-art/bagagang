/**
 * Le moteur de la Terre en 3D : une seule carte, du globe entier jusqu'à la rue.
 *
 * Il ne connaît rien de l'app : il reçoit des ordres et renvoie des nouvelles (`protocol.ts`).
 * Fabriqué à part (`npm run earth`) et chargé seulement quand une carte s'affiche.
 */
import type { FullCamera } from './flight';
import { DEFAULT_OPTIONS, type EarthCamera, type EarthCommand, type EarthEvent, type EarthFrame, type EarthOptions } from './protocol';
import { EarthView } from './view';

export interface EarthSetup {
  /** Dossier du moteur (`…/earth`), sans barre à la fin. */
  assets: string;
  /** Empreinte du moteur : les fichiers d'une ancienne version ne sont pas réutilisés. */
  version?: string;
  /** Adresses des tâches de fond, quand leur code est déjà là (app iPhone) ; sinon, il vient du dossier. */
  workers?: { map: string; city: string };
  camera: EarthCamera;
  /** Points à cadrer à l'ouverture (`camera` sert alors s'il n'y en a aucun). */
  frame?: EarthFrame;
  options?: Partial<EarthOptions>;
}

export interface Earth {
  send(command: EarthCommand): void;
  resize(): void;
  destroy(): void;
}

export function canDrawEarth(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const works = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return works;
  } catch {
    return false;
  }
}

/** Au-delà, le téléphone n'y arrive pas : l'app montre l'ancienne carte. */
const MAX_LOSSES = 3;

export function createEarth(container: HTMLElement, setup: EarthSetup, onEvent: (event: EarthEvent) => void): Earth {
  let options: EarthOptions = { ...DEFAULT_OPTIONS, ...setup.options };
  let view: EarthView | null = null;
  let losses = 0;
  let level = 0;
  const open = (camera: EarthCamera | FullCamera, frame?: EarthFrame) => {
    try {
      view = new EarthView(container, { assets: setup.assets, version: setup.version, workers: setup.workers, camera, frame, options, level }, onEvent, recover);
    } catch (error) {
      console.warn('Terre en 3D :', error);
      onEvent({ type: 'failed', reason: 'webgl' });
    }
  };
  /** L'iPhone reprend parfois la carte graphique (app en arrière-plan) : on redessine tout, au même endroit. */
  const recover = () => {
    if (!view) return;
    const camera = view.camera();
    level = Math.min(3, view.level + (losses ? 1 : 0));
    view.destroy();
    view = null;
    if (++losses > MAX_LOSSES) onEvent({ type: 'failed', reason: 'webgl' });
    else open(camera);
  };
  open(setup.camera, setup.frame);
  return {
    send(command) {
      if (command.type === 'set') options = { ...options, ...command.options };
      view?.send(command, options);
    },
    resize: () => view?.resize(),
    destroy() {
      view?.destroy();
      view = null;
    },
  };
}
