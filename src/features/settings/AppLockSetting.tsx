import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useSession } from '@/data/session';
import { t } from '@/i18n';
import { setAppLock } from '@/services/appLock';
import { deviceLockAvailable } from '@/services/deviceLock';
import { Card, SectionHeader, SwitchRow, useToast } from '@/ui';

/** Réglages › Sécurité : demander Face ID ou le code à chaque ouverture de l'app (téléphone seulement). */
export function AppLockSetting() {
  const toast = useToast();
  const on = useSession((state) => state.appLock === true);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    let alive = true;
    void deviceLockAvailable().then((value) => {
      if (alive) setAvailable(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Un navigateur n'a pas de Face ID : le réglage n'y est pas proposé.
  if (Platform.OS === 'web') return null;

  const change = async (value: boolean) => {
    const result = await setAppLock(value, t('settings.security.unlockPrompt'), t('common.cancel'));
    if (result === 'unavailable') toast.show(t('settings.security.needsDeviceLock'), { tone: 'danger' });
  };

  return (
    <>
      <SectionHeader title={t('settings.security.section')} />
      <Card padding="none">
        <SwitchRow
          label={t('settings.security.appLock')}
          description={available || on ? t('settings.security.appLockHint') : t('settings.security.needsDeviceLock')}
          icon="lock-closed-outline"
          value={on}
          onValueChange={(value) => void change(value)}
          testID="settings-app-lock"
        />
      </Card>
    </>
  );
}
