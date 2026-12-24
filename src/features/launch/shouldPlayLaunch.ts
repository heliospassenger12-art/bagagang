import { Platform } from 'react-native';

/** Décision prise une seule fois par lancement de l'app (pas en revenant d'arrière-plan). */
let decision: boolean | null = null;

/**
 * `true` si l'ouverture doit se jouer : toujours sur téléphone, et à chaque ouverture du site.
 * Sur le site, `?launch=0` la saute ; un navigateur piloté par un programme (parcours automatiques)
 * ne la joue que si l'adresse contient `?launch=1`.
 */
export function shouldPlayLaunch(): boolean {
  if (decision === null) {
    const web = globalThis as { location?: { search?: string }; navigator?: { webdriver?: boolean } };
    const search = web.location?.search ?? '';
    if (Platform.OS !== 'web' || search.includes('launch=1')) decision = true;
    else decision = !search.includes('launch=0') && web.navigator?.webdriver !== true;
  }
  return decision;
}
