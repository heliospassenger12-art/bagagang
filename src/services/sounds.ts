/**
 * Les sons de BagaGang : un piano feutré et des nappes d'air, bas et doux, tous accordés entre eux.
 * Fichiers fabriqués par `scripts/sons/fabriquer.py` (rien ne vient d'ailleurs), dans `assets/sounds/`.
 *
 * Le volume est réglé DANS les fichiers : Safari sur iPhone ignore celui que demande un site.
 * Toute l'app passe par ici. Un son raté n'est jamais grave : aucune fonction ne lève d'erreur.
 * Sur iPhone, ils suivent le bouton silencieux (on ne touche pas à la session audio). Réglage : `session.sounds`.
 */
import { session } from '@/data/session';

const FILES = {
  /** Un toucher : à peine un souffle de feutre. */
  tap: require('@/assets/sounds/toucher.m4a'),
  /** C'est fait : deux notes qui montent. */
  done: require('@/assets/sounds/fait.m4a'),
  /** Une étape du voyage validée : la signature, trois notes sur une nappe. */
  bagagang: require('@/assets/sounds/bagagang.m4a'),
  /** Message envoyé. */
  send: require('@/assets/sounds/envoi.m4a'),
  /** Message reçu : deux notes qui se posent. */
  message: require('@/assets/sounds/message.m4a'),
  /** Refus, erreur. */
  oops: require('@/assets/sounds/oups.m4a'),
  /** Une pochette explose : l'air gonfle, un accord s'ouvre. */
  bloom: require('@/assets/sounds/envol.m4a'),
  /** On lance un appel. */
  call: require('@/assets/sounds/appel.m4a'),
} as const;

export type SoundName = keyof typeof FILES;

interface Player {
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
