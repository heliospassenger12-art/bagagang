import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';

import { IconButton } from './IconButton';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Grand titre à la iOS (34 pt) sous la barre, pour les écrans principaux. */
  large?: boolean;
  /**
   * `true` : chevron « retour » qui revient à l'écran précédent.
   * Une fonction : même chevron, mais c'est elle qui est appelée.
   */
  back?: boolean | (() => void);
  /** Actions à droite (un ou deux `IconButton`). */
  right?: ReactNode;
}

function goBack() {
  // Sur le web, une page ouverte directement n'a pas d'historique : on revient alors à l'accueil.
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * En-tête affiché DANS l'écran (l'en-tête natif est masqué partout).
 * À placer dans `<Screen header={...}>` ou en premier enfant d'un `Screen`.
 */
export function ScreenHeader({ title, subtitle, large = false, back = false, right }: ScreenHeaderProps) {
  const theme = useTheme();
  const { spacing } = theme;
  const onBack = typeof back === 'function' ? back : goBack;

  const backButton = back ? (
    <IconButton
      icon="chevron-back"
      onPress={onBack}
      accessibilityLabel={t('common.back')}
      size="lg"
      // Marge négative : le chevron s'aligne sur le bord du contenu malgré sa zone tactile de 48 pt.
      style={styles.back}
    />
  ) : null;

  if (large) {
    return (
      <View style={{ paddingBottom: spacing.md }}>
        {back || right ? (
          <View style={styles.bar}>
            {backButton}
            <View style={styles.flex} />
            {right ? <View style={[styles.right, { gap: spacing.xs }]}>{right}</View> : null}
          </View>
        ) : (
          <View style={{ height: spacing.md }} />
        )}
        <Text variant="largeTitle" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="subhead" tone="secondary" style={{ marginTop: spacing.xs }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.bar, { gap: spacing.xs, paddingBottom: spacing.sm }]}>
      {backButton}
      <View style={styles.flex}>
        <Text variant="headline" numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={[styles.right, { gap: spacing.xs }]}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  flex: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center' },
  back: { marginLeft: -12 },
});
