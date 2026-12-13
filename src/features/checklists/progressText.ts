import type { Progress } from '@/domain/checklists';
import { t, tn } from '@/i18n';

/** « 12/20 effectués », ou « Aucun élément pour l’instant » pour une liste vide. */
export function progressText(progress: Progress): string {
  if (progress.total === 0) return t('checklists.progressEmpty');
  return tn('checklists.progress', progress.done, { total: progress.total });
}
