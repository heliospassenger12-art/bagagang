/** Qui arrive, et comment : jamais deux fois de suite la même entrée (demande du propriétaire, 31/12). */
import type { Companion } from '@/domain/companions';
import type { GangPictureId } from '@/ui/gangPictures';

import { ARRIVAL_TRACKS, type ArrivalTrackId } from './arrivalTracks';

/** Le bébé ne tombe pas, ne roule pas, ne saute pas : il apparaît en fondu, et c'est tout. */
export type Arrival = ArrivalTrackId | 'fade';

/** Un avatar : la personne s'est dessinée elle-même. En fauteuil roulant, elle a ses propres entrées. */
export type Arriving = Companion | 'avatar' | 'wheelchair' | 'seated';

/** Les entrées de chacun, dans l'ordre. Les animaux arrivent sur leurs pattes ou dans la valise, l'oiseau en volant. */
const WAYS: Readonly<Record<Arriving, readonly Arrival[]>> = {
  // « Chaque avatar arrive à sa façon » : en sautant, en courant, en glissant…
  avatar: ['sky', 'stroll', 'slide', 'parachute', 'hops', 'trunk', 'plane', 'toss'],
  // Il roule jusqu'à sa place, descend en parachute ou de l'avion ; ni galipette, ni valise.
  wheelchair: ['slide', 'parachute', 'plane'],
  // Un voyageur illustré que l'on vient de cocher « mobilité réduite » : il revient en roulant, simplement.
  seated: ['slide'],
  adult: ['sky', 'parachute', 'toss', 'trunk', 'plane', 'slide'],
  teen: ['slide', 'toss', 'plane', 'sky', 'trunk'],
  child: ['trunk', 'parachute', 'plane', 'slide'],
  baby: ['fade'],
  dog: ['hops', 'slide'],
  cat: ['trunk', 'hops'],
  rabbit: ['hops', 'trunk'],
  rodent: ['parachute', 'hops', 'trunk'],
  bird: ['flutter'],
  other: ['stroll', 'trunk'],
};

/** Tire l'entrée suivante de chacun, à tour de rôle, en évitant celle qu'on vient de voir. */
export function createArrivals(): (kind: Arriving) => Arrival {
  const turns = new Map<Arriving, number>();
  let last: Arrival | null = null;
  return (kind) => {
    const ways = WAYS[kind];
    let turn = turns.get(kind) ?? 0;
    if (ways.length > 1 && ways[turn % ways.length] === last) turn += 1;
    turns.set(kind, turn + 1);
    last = ways[turn % ways.length] as Arrival;
    return last;
  };
}

/** L'instant (ms) où il touche vraiment le sol : le tapis, le petit bruit et les autres qui sautillent. */
export const LANDS_AT: Readonly<Record<ArrivalTrackId, number>> = {
  sky: 596,
  toss: 763,
  slide: 620,
  parachute: 1092,
  trunk: 817,
  plane: 521,
  hops: 913,
  flutter: 1267,
  stroll: 1292,
};

/** On ne regarde pas un ciel vide : ce qui tombe de très haut commence juste au-dessus de l'écran (ms sautées). */
const SKIPPED: Partial<Record<ArrivalTrackId, number>> = { sky: 230, parachute: 200 };
/** Sa part de l'élan de côté une fois au sol : la galipette retombe près de sa place, pas hors de l'écran. */
const DRIFT: Partial<Record<ArrivalTrackId, number>> = { toss: 0.4 };
const SLOWED: Partial<Record<ArrivalTrackId, number>> = { plane: 1.7, slide: 1.3, toss: 1.1 };
/** Ce qu'on voit au-dessus des pieds de la première rangée, en points : on ne saute pas plus haut. */
const HEADROOM = 290;

export interface Entrance {
  /** 1 : il vient de la gauche ; -1 : de la droite (tout est retourné). */
  side: 1 | -1;
  /** Départ, atterrissage : en ms du mouvement enregistré. */
  from: number;
  lands: number;
  /** Part gardée du chemin de côté et de la hauteur. */
  drift: number;
  lift: number;
  /** Chemin de côté ajouté jusqu'à l'atterrissage (en tailles du personnage), pour partir du bord de l'écran. */
  extra: number;
  /** Rejoué plus lentement que nature : ce qui traverse la scène, on doit avoir le temps de le voir. */
  slow: number;
  /** Part gardée du balancement : un fauteuil roule bien à plat. */
  tilt: number;
}

/** Règle le mouvement enregistré sur la place de chacun : `middle`, le milieu de sa place ; `below`, la hauteur au-dessus de sa rangée. */
export function entranceOf(id: ArrivalTrackId, who: { width: number; height: number; middle: number; stage: number; below: number }, as: 'avatar' | 'wheelchair' | null = null): Entrance {
  const track = ARRIVAL_TRACKS[id];
  const { width, height, middle, stage, below } = who;
  const near = middle <= stage / 2 ? 1 : -1;
  // La galipette et l'avion passent par-dessus les autres : ils viennent du bord le plus loin.
  const side = id === 'toss' || id === 'plane' ? (-near as 1 | -1) : near;
  const drift = DRIFT[id] ?? 1;
  const start = Math.abs(track.x[0] ?? 0) * drift;
  const away = ((side === 1 ? middle : stage - middle) + width / 2 + 24) / height;
  const falls = id === 'sky' || id === 'parachute' || id === 'trunk';
  const peak = Math.max(...track.y);
  const bounded = id === 'plane' || id === 'trunk' || id === 'toss';
  return {
    side,
    from: SKIPPED[id] ?? 0,
    lands: LANDS_AT[id],
    drift,
    lift: bounded ? Math.min(1, Math.max(0.3, (HEADROOM + below - height) / (peak * height))) : 1,
    extra: falls ? 0 : Math.max(0, away - start),
    // Un avatar court ; un animal (« Autre ») trottine.
    slow: as && id === 'stroll' ? 0.82 : (SLOWED[id] ?? 1),
    tilt: as !== 'wheelchair' ? 1 : id === 'slide' ? 0 : 0.35,
  };
}

/**
 * Debout, en l'air (bras levés, ou en pleine course pour un animal), à l'appui (genoux pliés). Un avatar a aussi ses deux
 * foulées et un salut.
 */
export const POSE = { stand: 0, jump: 1, land: 2, runLeft: 3, runRight: 4, greet: 5 } as const;
/** Une fois arrivé, il salue le temps d'être vu, puis reprend la pose qu'il s'est choisie. */
export const GREET_MS = 800;
const OFF_GROUND = 0.06;
const BEND_MS = 150;

/** La pose à chaque image du mouvement enregistré. `runs` : un animal, qui court ou vole jusqu'à sa place. */
export function posesOf(id: ArrivalTrackId, runs: boolean): number[] {
  const track = ARRIVAL_TRACKS[id];
  const top = track.y[0] ?? 0;
  const step = track.ms / (track.y.length - 1);
  return track.y.map((y, index) => {
    const ms = index * step;
    if (runs) return ms < LANDS_AT[id] ? POSE.jump : POSE.stand;
    // Debout sur l'avion, ou sur ses glissades : les genoux pliés, les bras écartés pour l'équilibre.
    if (id === 'plane' && y > top * 0.93) return POSE.land;
    if (id === 'slide') return ms < 480 ? POSE.land : POSE.stand;
    if (y > OFF_GROUND) return POSE.jump;
    return track.landings.some((landing) => ms >= landing - step && ms < landing + BEND_MS) ? POSE.land : POSE.stand;
  });
}

/** Les gestes d'un avatar, à chaque image du mouvement enregistré ; le dernier (le salut) dure ensuite `GREET_MS`. */
export function avatarPosesOf(id: ArrivalTrackId): number[] {
  const track = ARRIVAL_TRACKS[id];
  const step = track.ms / (track.y.length - 1);
  const landings: readonly number[] = track.landings;
  const calm = Math.max(LANDS_AT[id], ...landings) + BEND_MS;
  return posesOf(id, false).map((pose, index) => {
    const ms = index * step;
    // En courant ou en bondissant, une jambe puis l'autre.
    if ((id === 'stroll' || id === 'hops') && ms < LANDS_AT[id]) return landings.filter((landing) => landing <= ms + 1).length % 2 ? POSE.runRight : POSE.runLeft;
    return ms > calm ? POSE.greet : pose;
  });
}

const ADULTS: readonly GangPictureId[] = ['adultCurly', 'adultHat', 'adultGlasses', 'adultBun', 'adultStripes', 'adultBraids', 'adultSilver'];
const TEENS: readonly GangPictureId[] = ['teenHoodie', 'teenSkate', 'teenVarsity'];
const CHILDREN: readonly GangPictureId[] = ['childTeddy', 'childPuffs', 'childPinwheel', 'childSun'];
const BABIES: readonly GangPictureId[] = ['babySun', 'babyLagoon'];

/**
 * Le dessin du `rank`-ième de sa sorte (à partir de 0) : deux voisins ne se ressemblent pas. `null` : un animal dont on ne
 * sait rien ; on ne devine pas, une patte le représente.
 */
export function pictureOf(kind: Companion, rank: number, name = ''): GangPictureId | null {
  const from = (list: readonly GangPictureId[]) => list[rank % list.length] as GangPictureId;
  switch (kind) {
    case 'adult':
      return from(ADULTS);
    case 'teen':
      return from(TEENS);
    case 'child':
      return from(CHILDREN);
    case 'baby':
      return from(BABIES);
    case 'other':
      return /tortue/iu.test(name) ? 'turtle' : null;
    default:
      return kind;
  }
}
