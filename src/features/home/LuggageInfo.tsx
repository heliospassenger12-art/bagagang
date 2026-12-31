import { t } from '@/i18n';
import { InfoButton } from '@/ui';

/** « Ce qui ne suit pas » : de Safari à l'icône de l'écran d'accueil. */
export function LuggageInfo() {
  return (
    <InfoButton
      title={t('home.luggage.title')}
      label={t('home.luggage.title')}
      lines={[t('home.luggage.stays'), t('home.luggage.shared'), t('home.luggage.sealed'), t('home.luggage.after')]}
      testID="luggage-info"
    />
  );
}
