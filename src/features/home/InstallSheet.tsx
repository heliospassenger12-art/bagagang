import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import type { installGuide } from '@/services/webApp';
import { Sheet, Text, useTheme } from '@/ui';

const STEPS = ['one', 'two', 'three'] as const;

/** Site ouvert dans le navigateur d'un téléphone : comment poser BagaGang sur l'écran d'accueil. */
export function InstallSheet({ guide, hasTrips, visible, onClose }: { guide: NonNullable<ReturnType<typeof installGuide>>; hasTrips: boolean; visible: boolean; onClose: () => void }) {
  const { colors, spacing } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} title={t('home.install.title')} scroll testID="install-sheet">
      <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
        {STEPS.map((step, index) => (
          <View key={step} style={[styles.step, { gap: spacing.md }]}>
            <View style={[styles.number, { backgroundColor: colors.primary }]}>
              <Text variant="headline" style={{ color: colors.onPrimary }}>
                {index + 1}
              </Text>
            </View>
            <Text style={styles.words}>{t(`home.install.${guide}.${step}`)}</Text>
          </View>
        ))}
        {/* Sur Android, l'appli installée retrouve ce que le navigateur a gardé : seul l'iPhone repart de zéro. */}
        {guide === 'iphone' ? (
          <Text variant="footnote" tone="secondary" testID="install-warning">
            {`${t(hasTrips ? 'home.install.trips' : 'home.install.before')} ${t('home.install.safari')}`}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'center' },
  number: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1 },
});
