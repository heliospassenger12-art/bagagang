import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, tileColors, useTheme } from '@/ui';

import { AlertDot } from './AlertDot';
import { useEntryInfo } from './useEntryInfo';
import { useMissingPapers } from './useMyPapers';

/**
 * Bouton rose vif « Documents légaux », posé à côté de la destination sur la photo du voyage. Une
 * pastille rouge « ! » reste affichée tant qu'il manque dans l'app un papier demandé par le pays.
 */
export function DocumentsButton({ tripId, destination, userId }: { tripId: ID; destination: string; userId: ID }) {
  const { spacing, radius } = useTheme();
  const info = useEntryInfo(destination);
  const missing = useMissingPapers(userId, info?.rule ?? null);
  return (
    <PressableScale
      onPress={() => router.push(`/trip/${tripId}/documents`)}
      accessibilityRole="button"
      accessibilityLabel={missing ? t('entry.buttonMissingA11y') : t('entry.buttonA11y')}
      hitSlop={6}
      style={[
        styles.button,
        { backgroundColor: tileColors.flash, borderRadius: radius.pill, paddingHorizontal: spacing.md, gap: spacing.xs },
      ]}
      testID="open-documents">
      <Icon name="document-text" size={16} color={tileColors.white} />
      <Text variant="footnote" weight="bold" numberOfLines={1} style={{ color: tileColors.white }}>
        {t('entry.button')}
      </Text>
      {missing ? (
        <View style={styles.dot}>
          <AlertDot size={20} testID="documents-alert" />
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  dot: { position: 'absolute', top: -8, right: -8 },
});
