import { useSession } from '@/data/session';
import { t } from '@/i18n';
import { InfoButton } from '@/ui';

/** « Ce qui ne suit pas » : de Safari à l'icône de l'écran d'accueil. */
export function LuggageInfo() {
  const locked = useSession((state) => state.webLock !== null);
  const lines = [t('home.luggage.stays'), ...(locked ? [t('home.luggage.lock')] : []), t('home.luggage.shared'), t('home.luggage.sealed'), t('home.luggage.after')];
  return (
    <InfoButton
      title={t('home.luggage.title')}
      label={t('home.luggage.title')}
      lines={lines}
      testID="luggage-info"
    />
  );
}
