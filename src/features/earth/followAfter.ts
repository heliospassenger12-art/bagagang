import type { EarthCommand } from '@/earth/protocol';

/**
 * Le suivi encore en cours après cet ordre. La carte se ferme quand on quitte l'écran : rouverte, elle doit reprendre
 * celui que l'écran croit toujours actif.
 */
export function followAfter(before: EarthCommand | null, command: EarthCommand): EarthCommand | null {
  if (command.type === 'follow') return command.id === null ? null : command;
  if (command.type === 'ride') return command;
  return command.type === 'set' || command.type === 'snapshot' ? before : null;
}

/** Les ordres donnés à une carte qui vient de s'ouvrir : accompagner quelqu'un passe avant tout, la carte s'ouvre sur lui. */
export function openingOrders(waiting: readonly EarthCommand[], following: EarthCommand | null): readonly EarthCommand[] {
  return following?.type === 'ride' ? [following] : waiting;
}
