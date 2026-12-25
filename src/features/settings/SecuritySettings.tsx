import { Platform, View } from 'react-native';

import { useSyncState } from '@/data/syncState';
import { RecoveryRow } from '@/features/account/RecoveryRow';
import { t } from '@/i18n';
import { SectionHeader, useTheme } from '@/ui';

import { AppLockSetting } from './AppLockSetting';

/** Réglages › Sécurité : verrou de l'app (téléphone) et code de secours (voyages chiffrés). */
export function SecuritySettings() {
  const { spacing } = useTheme();
  const hasCode = useSyncState((state) => state.accountUserId !== null && (state.keyringLocked || state.recoveryCode !== null));
  if (Platform.OS === 'web' && !hasCode) return null;
  return (
    <>
      <SectionHeader title={t('settings.security.section')} />
      <View style={{ gap: spacing.sm }}>
        <AppLockSetting />
        <RecoveryRow kind="setting" />
      </View>
    </>
  );
}
