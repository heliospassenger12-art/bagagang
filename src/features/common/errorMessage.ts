/**
 * Transforme une erreur levée par un service en phrase française à afficher
 * (toast). Les écrans peuvent fournir un texte plus précis pour certains cas.
 */
import { t } from '@/i18n';
import { serviceErrorCode, type ServiceErrorCode } from '@/services/errors';

export type ErrorMessages = Partial<Record<ServiceErrorCode, string>>;

export function errorMessage(error: unknown, overrides: ErrorMessages = {}): string {
  const code = serviceErrorCode(error);
  if (!code) return t('common.error');
  const custom = overrides[code];
  if (custom) return custom;
  switch (code) {
    case 'not-found':
      return t('common.errors.notFound');
    case 'forbidden':
      return t('common.errors.forbidden');
    case 'needs-author':
      return t('common.errors.needsAuthor');
    case 'invalid':
      return t('common.errors.invalid');
    case 'needs-account':
      return t('common.errors.needsAccount');
    case 'needs-link':
      return t('account.join.needsLink');
    case 'network':
      return t('common.errors.network');
    default:
      return t('common.error');
  }
}
