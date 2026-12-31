import { t } from '@/i18n';
import type { useToast } from '@/ui';

/** Ce qu'on dit après la déconnexion : caché, ou encore visible faute de place. */
export function leftToast(hidden: boolean): Parameters<ReturnType<typeof useToast>['show']> {
  return hidden ? [t('account.signedOutToast'), { tone: 'success' }] : [t('account.stillVisible'), { tone: 'danger' }];
}
