/**
 * Retour sous le doigt : petites vibrations de l'iPhone ET son BagaGang assorti (`sounds`).
 * Chacun a son réglage (`session.vibrations`, `session.sounds`).
 *
 * Toute l'app passe par ce fichier : sur le web il n'y a pas de moteur de
 * vibration, donc chaque fonction ne fait rien, et aucune ne peut faire
 * planter l'app (les erreurs sont avalées volontairement).
 */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { session } from '@/data/session';

import { sounds } from './sounds';

function run(effect: () => Promise<void>): void {
  if (Platform.OS === 'web' || session.get().vibrations === false) return;
  try {
    // La promesse est volontairement ignorée : une vibration ratée n'est jamais grave.
    effect().catch(() => undefined);
  } catch {
    // module natif absent (tests, simulateur ancien) : on ignore
  }
}

export const haptics = {
  /** Petit « tic » sous le doigt : changement d'onglet, de segment, d'option. Sans son : il reviendrait trop souvent. */
  selection(): void {
    run(() => Haptics.selectionAsync());
  },
  /** Impact léger : un réglage vient de changer, une case est décochée. */
  light(): void {
    sounds.play('tap');
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
  },
  /** Impact moyen : action importante (suppression confirmée, envoi). */
  medium(): void {
    sounds.play('tap');
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
  },
  /** Réussite : case cochée, élément enregistré. */
  success(): void {
    sounds.play('done');
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },
  /** Une pochette explose (premier choix). */
  burst(): void {
    sounds.play('bloom');
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
  },
  /** Attention : action à confirmer. */
  warning(): void {
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
  },
  /** Échec d'une action. */
  error(): void {
    sounds.play('oops');
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
  },
};

/** Nom d'un retour haptique, ex. `'light'` (utilisé par les boutons du design system). */
export type HapticKind = keyof typeof haptics;
