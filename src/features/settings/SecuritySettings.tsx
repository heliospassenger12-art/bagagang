import { Platform, View } from 'react-native';

import { DevicesRow } from '@/features/account/Devices';
import { RecoveryRow } from '@/features/account/RecoveryRow';
import { t } from '@/i18n';
import { SectionHeader, useTheme } from '@/ui';

import { AppLockSetting } from './AppLockSetting';
import { ReminderDetailsSetting } from './ReminderDetailsSetting';
import { WebLockSetting } from './WebLockSetting';

/** Réglages › Sécurité : verrou de l'app (Face ID sur téléphone, code sur le site) et code de secours (voyages chiffrés). */
export function SecuritySettings() {
  const { spacing } = useTheme();
  return (
    <>
      <SectionHeader title={t('settings.security.section')} />
      <View style={{ gap: spacing.sm }}>
        {Platform.OS === 'web' ? <WebLockSetting /> : <AppLockSetting />}
        <ReminderDetailsSetting />
        <RecoveryRow kind="setting" />
        <DevicesRow />
      </View>
    </>
  );
}
