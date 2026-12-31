import { router, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { uncover } from '@/features/launch/pageCover';
import { t } from '@/i18n';
import { darkTheme, lightTheme, radius, readableOn, spacing, textStyle } from '@/ui/theme';

/**
 * Écran de secours : affiché à la place de l'app quand un écran plante (donnée inattendue…).
 * Il ne dépend d'aucun réglage de l'app (thème, session) : il doit s'afficher même si eux sont en
 * cause. Le détail technique n'est jamais montré (il peut contenir des données) ; il part dans le
 * journal du téléphone.
 */
export function AppErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const theme = useColorScheme() === 'dark' ? darkTheme : lightTheme;

  useEffect(() => {
    console.warn('Écran en erreur :', error?.message);
  }, [error]);
  useEffect(() => uncover(), []);

  const goHome = () => {
    try {
      router.replace('/');
    } catch {
      // Navigation pas encore prête : « Réessayer » reste possible.
    }
    retry().catch(() => undefined);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <Text accessibilityRole="header" style={[textStyle('title'), styles.center, { color: theme.colors.text }]}>
        {t('common.crash.title')}
      </Text>
      <Text style={[textStyle('body'), styles.center, { color: theme.colors.textSecondary }]}>{t('common.crash.help')}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.crash.retry')}
        onPress={() => retry().catch(() => undefined)}
        style={[styles.button, { backgroundColor: theme.colors.primary }]}>
        <Text style={[textStyle('headline'), { color: readableOn(theme.colors.primary) }]}>{t('common.crash.retry')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={t('common.crash.home')} onPress={goHome} style={styles.link}>
        <Text style={[textStyle('headline'), { color: theme.colors.primary }]}>{t('common.crash.home')}</Text>
      </Pressable>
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
