import { Platform } from 'react-native';

import { useSession } from '@/data/session';
import { t } from '@/i18n';
import { setReminderDetails } from '@/services/reminderSync';
import { Card, SwitchRow } from '@/ui';

/** Dans Réglages › Sécurité : montrer le lieu et l'heure dans les rappels (téléphone seulement : le site n'envoie aucune notification). */
export function ReminderDetailsSetting() {
  const on = useSession((state) => state.reminderDetails === true);
  if (Platform.OS === 'web') return null;
  return (
    <Card padding="none">
      <SwitchRow
        label={t('settings.security.reminderDetails')}
        description={t('settings.security.reminderDetailsHint')}
        icon="notifications-outline"
        value={on}
        onValueChange={(value) => void setReminderDetails(value)}
        testID="settings-reminder-details"
      />
    </Card>
  );
}
