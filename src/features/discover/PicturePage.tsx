import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { BrandTitle, Screen, useBarColor, useSafeInsets, useTheme } from '@/ui';

import { RoundIcon } from './RoundIcon';

/** Une page ouverte depuis Explorer, dans le même esprit : un haut de page en couleur, un grand titre, puis de grandes images. */
export function PicturePage({ title, colors, info, children, testID }: { title: string; colors: { fill: string; ink: string }; info?: ReactNode; children: ReactNode; testID?: string }) {
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  const focused = useIsFocused();
  useBarColor(focused ? colors.fill : null);
  return (
    <Screen scroll padded={false} edges={[]} testID={testID}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.top, { backgroundColor: colors.fill, gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: insets.top + spacing.sm, paddingBottom: spacing.lg }]}>
        <View style={styles.bar}>
          {/* Une page ouverte directement n'a pas d'historique : on revient à l'accueil. */}
          <RoundIcon icon="chevron-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel={t('common.back')} testID="picture-page-back" />
          {info}
        </View>
        <BrandTitle size={30} color={colors.ink}>
          {title}
        </BrandTitle>
      </View>
      <View style={{ gap: spacing.lg, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>{children}</View>
    </Screen>
  );
}

/** Deux images par ligne. */
export function PictureGrid({ children, testID }: { children: ReactNode; testID?: string }) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.grid, { gap: spacing.md }]} testID={testID}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
