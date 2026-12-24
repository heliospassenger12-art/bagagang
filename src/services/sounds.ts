/**
 * Les sons de BagaGang : un seul instrument (lame de bois douce) et un seul motif, « Ba-ga-Gang », décliné.
 * Fichiers fabriqués par `scripts/sons/fabriquer.py` (rien ne vient d'ailleurs), dans `assets/sounds/`.
 *
 * Toute l'app passe par ici. Un son raté n'est jamais grave : aucune fonction ne lève d'erreur.
 * Sur iPhone, ils suivent le bouton silencieux (on ne touche pas à la session audio). Réglage : `session.sounds`.
 */
import { session } from '@/data/session';

const FILES = {
  /** Un toucher : la première note seule. */
  tap: require('@/assets/sounds/toc.m4a'),
  /** Un choix (onglet, pastille). */
  tick: require('@/assets/sounds/tic.m4a'),
  /** C'est fait : « ga-Gang ». */
  done: require('@/assets/sounds/fait.m4a'),
  /** Une étape du voyage validée : le motif entier. */
  bagagang: require('@/assets/sounds/bagagang.m4a'),
  /** Message envoyé. */
  send: require('@/assets/sounds/envoi.m4a'),
  /** Message reçu : le motif à l'envers. */
  message: require('@/assets/sounds/message.m4a'),
  /** Refus, erreur. */
  oops: require('@/assets/sounds/oups.m4a'),
  /** On lance un appel. */
  call: require('@/assets/sounds/appel.m4a'),
} as const;

export type SoundName = keyof typeof FILES;

const VOLUME: Record<SoundName, number> = { tap: 0.35, tick: 0.25, done: 0.5, bagagang: 0.6, send: 0.45, message: 0.6, oops: 0.5, call: 0.6 };

interface Player {
  volume: number;
  seekTo(seconds: number): Promise<void> | void;
  play(): void;
}

const players = new Map<SoundName, Player>();
let lastAt = 0;

function playerFor(name: SoundName): Player | null {
  const known = players.get(name);
  if (known) return known;
  // Chargé seulement au premier son : l'ouverture de l'app n'attend pas le module audio.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const audio = require('expo-audio') as typeof import('expo-audio');
  const player = audio.createAudioPlayer(FILES[name]) as unknown as Player;
  player.volume = VOLUME[name];
  players.set(name, player);
  return player;
}

export const sounds = {
  /** Joue un son, s'ils sont activés. Deux sons demandés au même instant : seul le premier part. */
  play(name: SoundName): void {
    if (process.env.JEST_WORKER_ID !== undefined) return;
    if (session.get().sounds === false) return;
    const now = Date.now();
    if (now - lastAt < 70) return;
    lastAt = now;
    try {
      const player = playerFor(name);
      if (!player) return;
      void Promise.resolve(player.seekTo(0)).catch(() => undefined);
      player.play();
    } catch {
      // module absent, lecture refusée par le navigateur avant le premier geste : on ignore
    }
  },
};
