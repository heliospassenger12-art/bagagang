/**
 * Tout ce que la carte fait d'elle-même : tourner dans l'espace, voyager jusqu'à une ville, en faire
 * doucement le tour, suivre un bus. Un doigt posé sur la carte arrête tout.
 */
import type { Map as MapLibreMap } from 'maplibre-gl';

import { voyageAt, voyageLength, type FullCamera } from './flight';
import { smooth } from './gl';

/** Marque nos propres mouvements, pour ne pas les prendre pour ceux du doigt. */
export const OWN = { own: true } as const;

const SPIN_PER_SECOND = 5;
const ORBIT_PER_SECOND = 2.6;
const ORBIT_SECONDS = 26;
/** En accompagnant un voyageur, une image toutes les 33 ms suffit : le mouvement est lent. */
const RIDE_STEP = 33;
/** En suivant un bus, la carte ne bouge que si le pas se voit (en points d'écran). */
const FOLLOW_STEP = 0.35;

/** Champ de vision : normal de loin, plus large en ville pour voir l'horizon et le ciel. */
export function fovFor(zoom: number, pitch: number): number {
  return 36.87 + 15.5 * smooth(11.5, 14.8, zoom) * smooth(10, 45, pitch);
}

/** Inclinaison permise : à plat vu de l'espace, presque au ras des toits en ville. */
export function pitchLimit(zoom: number): number {
  return 76 * smooth(3.2, 11.5, zoom);
}

/** Inclinaison naturelle quand on s'approche : la ville se redresse d'elle-même. */
export function naturalPitch(zoom: number): number {
  return 58 * smooth(12.6, 15.4, zoom);
}

export interface MotionHost {
  /** Moment où le nom de la ville peut tomber du ciel. */
  onName(name: string, camera: FullCamera): void;
  onArrived(): void;
  /** Où est maintenant ce que l'on suit ; `null` : perdu. */
  target(id: string): { lon: number; lat: number } | null;
  /** Le cadrage d'un voyageur accompagné, après `clock` millisecondes ; `null` : perdu. */
  shot(id: string, clock: number): FullCamera | null;
}

interface Trip {
  from: FullCamera;
  to: FullCamera;
  ms: number;
  clock: number;
  name: string | null;
}

export class Motion {
  spin = false;
  calm = false;
  /** Vrai dès qu'un doigt a touché la carte : elle ne tourne plus toute seule. */
  touched = false;
  private trip: Trip | null = null;
  private orbit = 0;
  private following: string | null = null;
  private riding: { id: string; from: FullCamera; ms: number; clock: number } | null = null;
  /** Temps écoulé depuis le dernier pas de suivi. */
  private pending = 0;
  private request = 0;
  private last = 0;

  constructor(private readonly map: MapLibreMap, private readonly host: MotionHost) {}

  get travelling(): boolean {
    return this.trip !== null;
  }

  /** Vrai pendant un mouvement que personne n'a fait du doigt. */
  get running(): boolean {
    return this.trip !== null || this.orbit > 0 || this.following !== null || this.riding !== null || this.spinning;
  }

  /** Vrai quand on suit un véhicule : la carte ne se redessine alors que de temps en temps, exprès. */
  get pacing(): boolean {
    return this.following !== null || (this.riding !== null && this.riding.clock > this.riding.ms);
  }

  private get spinning(): boolean {
    return this.spin && !this.touched && !this.calm && !document.hidden && this.map.getZoom() < 4;
  }

  camera(): FullCamera {
    const { lng, lat } = this.map.getCenter();
    return { lon: lng, lat, zoom: this.map.getZoom(), pitch: this.map.getPitch(), bearing: this.map.getBearing() };
  }

  /** Va voir ailleurs en passant par l'espace. */
  voyage(to: FullCamera, name: string | null, ms?: number) {
    this.stop();
    if (this.calm) {
      this.place(to);
      if (name) this.host.onName(name, to);
      this.host.onArrived();
      return;
    }
    const from = this.camera();
    this.trip = { from, to, ms: ms ?? voyageLength(from, to), clock: 0, name };
    this.wake();
  }

  follow(id: string | null) {
    this.stop();
    this.following = id;
    this.pending = 0;
    this.wake();
  }

  /** Va chercher un voyageur, puis l'accompagne en tournant lentement autour de lui. `now` : tout de suite, sans voler. */
  ride(id: string, now = false) {
    this.stop();
    const to = this.host.shot(id, 0);
    if (!to) return;
    const from = this.camera();
    this.riding = { id, from, ms: now || this.calm ? 0 : voyageLength(from, to), clock: 0 };
    if (!this.riding.ms) this.place(to);
    this.wake();
  }

  /** Arrête tout mouvement automatique. */
  stop() {
    this.trip = null;
    this.orbit = 0;
    this.following = null;
    this.riding = null;
  }

  /** Relance la boucle si quelque chose doit bouger. */
  wake() {
    if (this.request || !this.running) return;
    this.last = performance.now();
    this.request = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.request);
    this.request = 0;
    this.stop();
    this.spin = false;
  }

  place(camera: FullCamera) {
    this.map.setVerticalFieldOfView(fovFor(camera.zoom, camera.pitch), OWN);
    this.map.jumpTo({ center: [camera.lon, camera.lat], zoom: camera.zoom, pitch: camera.pitch, bearing: camera.bearing }, OWN);
  }

  private readonly tick = (now: number) => {
    this.request = 0;
    // Une image en retard ne fait pas sauter le voyage : il dure juste un peu plus longtemps.
    const step = Math.min(50, Math.max(0, now - this.last));
    this.last = now;
    const { trip, riding, map } = this;
    if (riding) {
      this.pending += step;
      const flying = riding.clock < riding.ms;
      if (flying || this.pending >= RIDE_STEP) {
        riding.clock += this.pending;
        this.pending = 0;
        const to = this.host.shot(riding.id, this.calm ? 0 : riding.clock);
        if (to) this.place(riding.clock < riding.ms ? voyageAt(riding.from, to, riding.clock / riding.ms) : to);
        if (flying && riding.clock >= riding.ms) this.host.onArrived();
      }
    } else if (trip) {
      trip.clock += step;
      const t = Math.min(1, trip.clock / trip.ms);
      this.place(voyageAt(trip.from, trip.to, t));
      if (trip.name && t > 0.86) {
        this.host.onName(trip.name, trip.to);
        trip.name = null;
      }
      if (t >= 1) {
        this.trip = null;
        // On fait un bout de tour de la ville, pour la voir vivre.
        this.orbit = trip.to.pitch > 30 && trip.to.zoom > 12 ? ORBIT_SECONDS : 0;
        this.host.onArrived();
      }
    } else if (this.following) {
      const target = this.host.target(this.following);
      if (target) {
        const here = map.getCenter();
        this.pending = Math.min(400, this.pending + step);
        const pull = this.calm ? 1 : 1 - Math.exp(-this.pending / 420);
        const pixels = (512 * 2 ** map.getZoom()) / 360;
        const away = Math.hypot(target.lon - here.lng, (target.lat - here.lat) / Math.cos((here.lat * Math.PI) / 180)) * pixels * pull;
        if (away > FOLLOW_STEP) {
          this.pending = 0;
          map.jumpTo({ center: [here.lng + (target.lon - here.lng) * pull, here.lat + (target.lat - here.lat) * pull] }, OWN);
        }
      }
    } else if (this.orbit > 0) {
      const speed = ORBIT_PER_SECOND * smooth(0, 5, this.orbit) * smooth(0, 3, ORBIT_SECONDS - this.orbit);
      this.orbit -= step / 1000;
      map.jumpTo({ bearing: map.getBearing() + (speed * step) / 1000 }, OWN);
    } else if (this.spinning) {
      const { lng, lat } = map.getCenter();
      map.jumpTo({ center: [lng + (SPIN_PER_SECOND * step) / 1000, lat] }, OWN);
    }
    if (this.running) this.request = requestAnimationFrame(this.tick);
  };
}
