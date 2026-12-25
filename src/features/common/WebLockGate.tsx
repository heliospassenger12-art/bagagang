import { useEffect, useRef, useState } from 'react';
import { AppState, Modal, StyleSheet, View } from 'react-native';

import { useSession } from '@/data/session';
import { t } from '@/i18n';
import { resetApp } from '@/services/users';
import { AWAY_MS, checkWebCode } from '@/services/webLock';
import { Button, confirm, Text, useTheme, Wordmark } from '@/ui';

import { WebCodeField } from './WebCodeField';

/**
 * Code d'ouverture du site (voir `services/webLock.ts`) : demandé à l'ouverture et après une minute d'absence ;
 * le contenu est caché dès que la page n'est plus visible. Dans une fenêtre `Modal`, ouverte après les autres :
 * une feuille restée ouverte (le code de secours, par exemple) ne passe donc pas par-dessus.
 */
export function WebLockGate() {
  const { colors, spacing } = useTheme();
  const enabled = useSession((state) => !!state.webLock);
  const [locked, setLocked] = useState(enabled);
  const [covered, setCovered] = useState(false);
  const [forgot, setForgot] = useState(false);
  const leftAt = useRef<number | null>(null);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        if (leftAt.current !== null && Date.now() - leftAt.current >= AWAY_MS) setLocked(true);
        leftAt.current = null;
        setCovered(false);
      } else {
        leftAt.current ??= Date.now();
        setCovered(true);
      }
    });
    return () => subscription.remove();
  }, []);

  // Code tout juste choisi, ou enlevé : on ne ferme pas la porte au nez de la personne.
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (enabled !== wasEnabled) {
    setWasEnabled(enabled);
    setLocked(false);
    setForgot(false);
  }

  const erase = async () => {
    const sure = await confirm({
      title: t('settings.security.webEraseTitle'),
      message: t('settings.security.webEraseMessage'),
      confirmLabel: t('settings.security.webErase'),
      destructive: true,
    });
    if (sure) await resetApp();
  };

  if (!enabled || (!locked && !covered)) return null;
  return (
    <Modal visible transparent={false} animationType="none" onRequestClose={() => undefined}>
      <View style={[styles.root, { backgroundColor: colors.background, gap: spacing.xl, padding: spacing.xl }]} testID="web-lock">
        <Wordmark />
        {locked ? (
          <View style={[styles.form, { gap: spacing.md }]}>
            <WebCodeField
              label={t('settings.security.webEnter')}
              action={t('settings.security.unlock')}
              onSubmit={async (code) => {
                const result = await checkWebCode(code);
                if (result.status === 'ok') setLocked(false);
                return result;
              }}
            />
            {forgot ? (
              <>
                <Text tone="secondary" align="center">
                  {t('settings.security.webForgotHint')}
                </Text>
                <Button title={t('settings.security.webErase')} variant="danger" onPress={() => void erase()} fullWidth testID="web-lock-erase" />
              </>
            ) : (
              <Button title={t('settings.security.webForgot')} variant="ghost" onPress={() => setForgot(true)} fullWidth testID="web-lock-forgot" />
            )}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  form: { alignSelf: 'center', width: '100%', maxWidth: 360 },
});
