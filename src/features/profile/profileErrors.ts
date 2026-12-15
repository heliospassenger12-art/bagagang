import type { ProfileErrors } from '@/domain/profile';
import { t } from '@/i18n';

/** Messages affichés sous les champs de la fiche, à partir des erreurs de `validateProfile`. */
export interface ProfileErrorTexts {
  name?: string;
  phone?: string;
  email?: string;
}

export function profileErrorTexts(errors: ProfileErrors): ProfileErrorTexts {
  return {
    name: errors.name ? t('profile.errors.name') : undefined,
    phone:
      errors.phone === 'too-long'
        ? t('profile.errors.phoneLong')
        : errors.phone
          ? t('profile.errors.phoneShort')
          : undefined,
    email: errors.email ? t('profile.errors.email') : undefined,
  };
}
