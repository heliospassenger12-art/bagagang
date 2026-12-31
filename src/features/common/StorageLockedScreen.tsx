import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { retryHydration, startOverAfterLock } from '@/data/hydration';
import { uncover } from '@/features/launch/pageCover';
import { t } from '@/i18n';
import { darkTheme, lightTheme, radius, readableOn, spacing, textStyle } from '@/ui/theme';

/**
 * Affiché au démarrage quand les données chiffrées ne peuvent pas être relues parce que le coffre de
 * l'appareil ne répond pas. Tant que cet écran est là, l'app n'écrit RIEN par-dessus ces données.
 * Comme l'écran de secours, il ne dépend d'aucun réglage de l'app (ils font partie de ce qui est chiffré).
 */
export function StorageLockedScreen() {
  const theme = useColorScheme() === 'dark' ? darkTheme : lightTheme;
  const [busy, setBusy] = useState(false);
  // « Repartir de zéro » demande un second appui, sur un bouton qui dit ce qu'il fait.
  const [confirming, setConfirming] = useState(false);
  useEffect(() => uncover(), []);

  const run = (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    work()
      .catch(() => undefined)
      .finally(() => setBusy(false));
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]} testID="storage-locked">
      <Text accessibilityRole="header" style={[textStyle('title'), styles.center, { color: theme.colors.text }]}>
        {t('common.locked.title')}
      </Text>
      <Text style={[textStyle('body'), styles.center, { color: theme.colors.textSecondary }]}>{t('common.locked.help')}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.locked.retry')}
        accessibilityState={{ busy }}
        onPress={() => run(retryHydration)}
        style={[styles.button, { backgroundColor: theme.colors.primary, opacity: busy ? 0.6 : 1 }]}
        testID="storage-locked-retry">
        <Text style={[textStyle('headline'), { color: readableOn(theme.colors.primary) }]}>{t('common.locked.retry')}</Text>
      </Pressable>
      {confirming ? (
        <>
          <Text style={[textStyle('footnote'), styles.center, { color: theme.colors.textSecondary }]}>{t('common.locked.startOverHelp')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.locked.startOverConfirm')}
            onPress={() => run(startOverAfterLock)}
            style={[styles.button, { backgroundColor: theme.colors.danger }]}
            testID="storage-locked-erase">
            <Text style={[textStyle('headline'), { color: readableOn(theme.colors.danger) }]}>{t('common.locked.startOverConfirm')}</Text>
          </Pressable>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.locked.startOver')}
          onPress={() => setConfirming(true)}
          style={styles.link}
          testID="storage-locked-start-over">
          <Text style={[textStyle('headline'), { color: theme.colors.textSecondary }]}>{t('common.locked.startOver')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  center: { textAlign: 'center' },
  button: {
    minHeight: 48,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.lg },
});
