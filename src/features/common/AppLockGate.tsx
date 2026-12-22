import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSession } from '@/data/session';
import { t } from '@/i18n';
import { deviceLockAvailable, unlockWithDevice } from '@/services/deviceLock';
import { useTheme, Wordmark } from '@/ui';
import { radius, readableOn, spacing, textStyle } from '@/ui/theme';

/**
 * Verrou de l'app (Réglages › Sécurité). Posé PAR-DESSUS toute l'app :
 * - à l'ouverture et à chaque retour d'arrière-plan, un écran opaque demande Face ID ou le code ;
 * - dès que l'app n'est plus au premier plan (sélecteur d'apps), le même écran cache le contenu.
 * Si le téléphone n'a plus de code, le verrou s'ouvre seul (il n'y a rien à vérifier).
 */
export function AppLockGate() {
  const theme = useTheme();
  const enabled = useSession((state) => state.appLock === true) && Platform.OS !== 'web';
  const [locked, setLocked] = useState(enabled);
  const [covered, setCovered] = useState(false);
  const asking = useRef(false);
  const enabledRef = useRef(enabled);
  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const unlock = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    try {
      if (!(await deviceLockAvailable())) setLocked(false);
      else if ((await unlockWithDevice(t('settings.security.unlockPrompt'), t('common.cancel'))) === 'ok') setLocked(false);
    } finally {
      asking.current = false;
    }
  }, []);

  // Demande au premier affichage.
  useEffect(() => {
    if (locked && enabled) void unlock();
    // Seulement à l'ouverture : les retours d'arrière-plan sont gérés plus bas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (!enabledRef.current) {
        setCovered(false);
        return;
      }
      // La fenêtre Face ID rend elle-même l'app « inactive » : on ne verrouille qu'en vrai arrière-plan.
      if (state === 'background') setLocked(true);
      setCovered(state !== 'active' && !asking.current);
      if (state === 'active') {
        setLocked((current) => {
          if (current) void unlock();
          return current;
        });
      }
    });
    return () => subscription.remove();
  }, [unlock]);

  if (!enabled || (!locked && !covered)) return null;
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: theme.colors.background }]}
      accessibilityViewIsModal
      testID="app-lock">
      <Wordmark />
      {locked ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('settings.security.unlock')}
          onPress={() => void unlock()}
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          testID="app-lock-unlock">
          <Text style={[textStyle('headline'), { color: readableOn(theme.colors.primary) }]}>{t('settings.security.unlock')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', gap: spacing.xl, padding: spacing.xl, zIndex: 1000, elevation: 1000 },
  button: { minHeight: 48, minWidth: 200, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, paddingHorizontal: spacing.xl },
});
