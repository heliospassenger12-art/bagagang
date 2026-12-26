/** La vue cinéma dans la page : sa toile, ses gestes, son horloge, et ce qu'elle fait quand l'écran disparaît. */
import { DEFAULT_CINEMA, type CinemaCommand, type CinemaEvent, type CinemaOptions } from './protocol';
import { firstLevel } from './levels';
import { Stage } from './stage';

export interface CinemaSetup {
  /** Dossier des fichiers du site (`…/earth`), et l'empreinte ajoutée à leur adresse. */
  assets: string;
  version: string;
  options: Partial<CinemaOptions>;
}

export interface Cinema {
  send(command: CinemaCommand): void;
  resize(): void;
  destroy(): void;
}

/** Degrés de ronde pour toute la largeur de l'écran. */
const SWEEP = 215;
/** Un doigt arrêté depuis ce temps ne lance plus la vue. */
const STILL_MS = 70;
/** Le téléphone reprend parfois la mémoire de la carte graphique : on recommence, mais pas sans fin. */
const MOST_LOSSES = 2;

export function canDrawCinema(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function createCinema(box: HTMLElement, setup: CinemaSetup, tell: (event: CinemaEvent) => void): Cinema {
  let options: CinemaOptions = { ...DEFAULT_CINEMA, ...setup.options };
  let stage: Stage | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let gone = false;
  let losses = 0;
  let frame = 0;
  let last = 0;
  let told = false;
  let touched = false;
  const version = setup.version ? `?v=${setup.version}` : '';

  const run = (now: number) => {
    frame = 0;
    if (gone || !stage) return;
    if (stage.lost) return;
    const drawn = stage.draw(now, last || now - 16);
    last = now;
    if (drawn && !told) {
      told = true;
      tell({ type: 'ready' });
    }
    wake();
  };
  /** Une image de plus, s'il y a quelque chose à voir ; sinon tout s'arrête jusqu'au prochain geste. */
  const wake = () => {
    if (frame || gone || !stage?.busy || document.hidden) {
      if (!frame) last = 0;
      return;
    }
    frame = requestAnimationFrame(run);
  };

  const open = async (level: number, view?: { yaw: number; pitch: number; zoom: number }) => {
    const mine = document.createElement('canvas');
    mine.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none';
    mine.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (gone || canvas !== mine) return;
      const kept = stage && { yaw: stage.orbit.yaw, pitch: stage.orbit.pitch, zoom: stage.orbit.zoom };
      // Reprise un cran plus bas : c'est souvent la mémoire qui manquait.
      const lower = (stage?.levelNumber ?? level) + 1;
      stage = null;
      canvas = null;
      mine.remove();
      if (++losses > MOST_LOSSES) tell({ type: 'failed', reason: 'webgl' });
      else setTimeout(() => !gone && void open(lower, kept ?? undefined), 400);
    });
    canvas = mine;
    box.append(mine);
    listen(mine);
    try {
      const opened = new Stage(mine, options, { folder: setup.assets, version }, level);
      if (view) Object.assign(opened.orbit, view);
      await opened.load();
      if (gone || canvas !== mine) return opened.destroy();
      opened.set(options);
      opened.settleMood();
      opened.resize();
      stage = opened;
      wake();
    } catch (error) {
      if (!gone && canvas === mine) tell({ type: 'failed', reason: error instanceof TypeError ? 'script' : 'webgl' });
    }
  };

  // --- Les gestes -------------------------------------------------------------------
  const fingers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  let wide = 0;
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const touch = () => {
    if (!touched) tell({ type: 'touched' });
    touched = true;
  };
  function listen(on: HTMLCanvasElement) {
    const at = (event: PointerEvent) => ({ x: event.clientX, y: event.clientY });
    on.addEventListener('pointerdown', (event) => {
      on.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, at(event));
      moved = event.timeStamp;
      stage?.orbit.grab();
      if (fingers.size === 2) wide = spread();
      wake();
    });
    on.addEventListener('pointermove', (event) => {
      const before = fingers.get(event.pointerId);
      if (!before || !stage) return;
      const now = at(event);
      fingers.set(event.pointerId, now);
      if (fingers.size === 1) {
        const k = SWEEP / Math.max(280, Math.min(box.clientWidth, 620));
        stage.orbit.drag(-(now.x - before.x) * k, (now.y - before.y) * k * 0.72, (event.timeStamp - moved) / 1000);
        if (Math.abs(now.x - before.x) + Math.abs(now.y - before.y) > 1) touch();
      } else if (fingers.size === 2) {
        const next = spread();
        if (wide > 0 && next > 0) stage.orbit.pinch(wide / next);
        wide = next;
        touch();
      }
      moved = event.timeStamp;
      wake();
    });
    const up = (event: PointerEvent) => {
      if (!fingers.delete(event.pointerId)) return;
      if (fingers.size === 0) stage?.orbit.release(event.timeStamp - moved > STILL_MS);
      // Un doigt sur deux est parti : l'autre reprend sans saut.
      else stage?.orbit.grab();
      wide = fingers.size === 2 ? spread() : 0;
      wake();
    };
    on.addEventListener('pointerup', up);
    on.addEventListener('pointercancel', up);
    on.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        stage?.orbit.pinch(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.004));
        wake();
      },
      { passive: false },
    );
    // Au clavier : les flèches tournent, + et − rapprochent.
    on.tabIndex = 0;
    on.addEventListener('keydown', (event) => {
      const step = ({ ArrowLeft: [-20, 1], ArrowRight: [20, 1], '+': [0, 0.8], '=': [0, 0.8], '-': [0, 1.25] } as const)[event.key as '+'];
      if (!step) return;
      event.preventDefault();
      stage?.orbit.turn(step[0], step[1]);
      touch();
      wake();
    });
    on.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  document.addEventListener('visibilitychange', wake);
  void open(firstLevel(window.matchMedia('(pointer: coarse)').matches));

  return {
    send(command) {
      if (command.type === 'turn') stage?.orbit.turn(command.by, command.closer);
      else {
        const vehicle = options.scene.vehicle;
        options = { ...options, ...command.options };
        if (options.scene.vehicle !== vehicle) {
          // Un autre véhicule, un autre monde : tout est refait.
          const level = stage?.levelNumber ?? 0;
          const [old, oldCanvas] = [stage, canvas];
          stage = null;
          canvas = null;
          old?.destroy();
          oldCanvas?.remove();
          fingers.clear();
          told = false;
          void open(level);
        } else stage?.set(options);
      }
      wake();
    },
    resize() {
      stage?.resize();
      wake();
    },
    destroy() {
      gone = true;
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', wake);
      stage?.destroy();
      canvas?.remove();
      stage = null;
      canvas = null;
    },
  };
}
