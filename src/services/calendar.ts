/**
 * « Ajouter à mon calendrier », sur le SITE seulement : il ne sait pas envoyer de notification, l'agenda du téléphone, lui,
 * sonne. Le fichier est fabriqué ici même et remis au téléphone : rien ne part sur Internet. L'app iPhone garde ses propres
 * rappels (`notifications.ts`).
 */
import { Platform } from 'react-native';

import { isPlainSafari, onIphone } from './webApp';

/** `sheet` : le téléphone a pris la main ; `file` : rangé dans les téléchargements ; `closed` : la personne a refermé. */
export type CalendarOutcome = 'sheet' | 'file' | 'closed' | 'failed';

/** Vrai sur le site : aucun rappel n'y sonne. */
export const NO_REMINDERS_HERE = Platform.OS === 'web';

/**
 * Safari ouvre lui-même la fiche « Ajouter » d'un fichier de calendrier. L'icône de l'écran d'accueil et les autres
 * navigateurs de l'iPhone ne savent pas : on y passe par la feuille de partage.
 */
export function calendarNeedsSharing(): boolean {
  return onIphone() && !isPlainSafari();
}

/** À appeler dans le toucher même : le téléphone refuse la feuille de partage et le fichier s'ils arrivent plus tard. */
export const addToCalendar = (content: string, fileName: string): Promise<CalendarOutcome> => handFile(content, fileName, 'text/calendar', calendarNeedsSharing());

/** Une trace de randonnée, pour une appli de carte ou une montre. Même règle : dans le toucher, sur le site seulement. */
export const handTrace = (content: string, fileName: string): Promise<CalendarOutcome> => handFile(content, fileName, 'application/gpx+xml', onIphone());

export async function handFile(content: string, fileName: string, type: string, share: boolean): Promise<CalendarOutcome> {
  if (!NO_REMINDERS_HERE || typeof document === 'undefined') return 'failed';
  try {
    if (share) {
      const data = { files: [new File([content], fileName, { type })] };
      if (navigator.canShare?.(data)) {
        await navigator.share(data);
        return 'sheet';
      }
    }
    const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.target = '_self';
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
    // L'adresse temporaire est libérée plus tard : le téléphone a largement le temps de lire le fichier.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return onIphone() ? 'sheet' : 'file';
  } catch (error) {
    return error instanceof Error && error.name === 'AbortError' ? 'closed' : 'failed';
  }
}
