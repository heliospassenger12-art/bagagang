import { t } from '@/i18n';
import type { Undo } from '@/services/undo';
import type { ToastOptions } from '@/ui';

/** Le bandeau d'une suppression, avec « Annuler » quand c'est encore possible. */
export function undoable(undo: Undo | null, options: ToastOptions = {}): ToastOptions {
  return undo ? { ...options, action: { label: t('common.undo'), onPress: undo } } : options;
}
