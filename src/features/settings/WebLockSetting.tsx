import { useState } from 'react';
import { View } from 'react-native';

import { useSession } from '@/data/session';
import { WebCodeField } from '@/features/common/WebCodeField';
import { t } from '@/i18n';
import { removeWebCode, setWebCode, webLockAvailable } from '@/services/webLock';
import { Card, Sheet, SwitchRow, Text, useTheme, useToast } from '@/ui';

/** Réglages › Sécurité, sur le site : un code à 6 chiffres à l'ouverture. */
export function WebLockSetting() {
  const { spacing } = useTheme();
  const toast = useToast();
  const on = useSession((state) => !!state.webLock);
  const [open, setOpen] = useState(false);
  // Le code se tape deux fois : une faute de frappe enfermerait la personne dehors.
  const [first, setFirst] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);

  if (!webLockAvailable()) return null;

  const close = () => {
    setOpen(false);
    setFirst(null);
    setMismatch(false);
  };

  const choose = async (code: string) => {
    if (first === null) {
      setFirst(code);
      setMismatch(false);
    } else if (first !== code) {
      setFirst(null);
      setMismatch(true);
    } else if (await setWebCode(code)) {
      close();
      toast.show(t('settings.security.webOn'), { tone: 'success' });
    }
    return { status: 'ok' } as const;
  };

  const remove = async (code: string) => {
    const result = await removeWebCode(code);
    if (result.status === 'ok') {
      close();
      toast.show(t('settings.security.webOff'), { tone: 'success' });
    }
    return result;
  };

  return (
    <>
      <Card padding="none">
        <SwitchRow
          label={t('settings.security.webLock')}
          description={t('settings.security.webLockHint')}
          icon="lock-closed-outline"
          value={on}
          onValueChange={() => setOpen(true)}
          testID="settings-web-lock"
        />
      </Card>
      <Sheet visible={open} onClose={close} title={t('settings.security.webLock')} testID="web-lock-sheet">
        <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
          {on ? (
            <WebCodeField key="remove" label={t('settings.security.webEnter')} action={t('settings.security.webRemove')} onSubmit={remove} />
          ) : (
            <>
              <Text tone={mismatch ? 'danger' : 'secondary'}>
                {t(mismatch ? 'settings.security.webMismatch' : 'settings.security.webChooseHint')}
              </Text>
              <WebCodeField
                key={first === null ? 'first' : 'second'}
                label={t(first === null ? 'settings.security.webChoose' : 'settings.security.webRepeat')}
                action={t('settings.security.webNext')}
                onSubmit={choose}
              />
            </>
          )}
        </View>
      </Sheet>
    </>
  );
}
