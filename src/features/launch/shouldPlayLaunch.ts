import { Platform } from 'react-native';

/** Décision prise une seule fois par lancement de l'app (pas en revenant d'arrière-plan). */
let decision: boolean | null = null;

/**
 * `true` si l'animation d'ouverture doit se jouer : toujours sur téléphone.
 * Dans un navigateur (version de test), seulement si l'adresse contient `?launch=1` :
 * les parcours automatiques ne l'attendent pas, mais on peut toujours la regarder.
 */
export function shouldPlayLaunch(): boolean {
  if (decision === null) {
    const search = (globalThis as { location?: { search?: string } }).location?.search ?? '';
    decision = Platform.OS !== 'web' || search.includes('launch=1');
  }
  return decision;
}
