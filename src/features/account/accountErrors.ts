import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';

/** Message d'erreur de connexion (e-mail ou code). */
export function loginErrorMessage(error: unknown, step: 'email' | 'code'): string {
  const detail = error instanceof Error ? error.message : '';
  if (detail.includes('other account')) return t('account.errors.otherAccount');
  if (detail.includes('too-many')) return t('account.errors.tooMany');
  return errorMessage(error, { invalid: step === 'email' ? t('account.errors.email') : t('account.errors.code') });
}
