import { StyleSheet, View } from 'react-native';

import { formatBytes, type OfflineCategoryReport } from '@/domain/offline';
import { t } from '@/i18n';
import { Icon, Text, useTheme } from '@/ui';

import { CATEGORY_TEXT, categoryDetail } from './offlineText';

export interface OfflineCategoryRowProps {
  category: OfflineCategoryReport;
}

/** Une rubrique du voyage : coche (ou alerte), nombre d'éléments et place occupée. */
export function OfflineCategoryRow({ category }: OfflineCategoryRowProps) {
  const { colors, spacing, radius } = useTheme();
  const text = CATEGORY_TEXT[category.id];
  const detail = categoryDetail(category);
  // Dans un navigateur, la taille des fichiers est inconnue : on ne donne pas de chiffre trompeur.
  let size = formatBytes(category.bytes);
  if (category.unknownFiles > 0) size = t('offline.categories.sizeUnknown');
  const empty = category.count === 0;

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={t('offline.categories.rowA11y', {
        title: t(text.title),
        detail: empty ? detail : `${detail}, ${size}`,
        state: t(category.complete ? 'offline.categories.rowOk' : 'offline.categories.rowMissing'),
      })}
      testID={`offline-category-${category.id}`}
      style={[styles.row, { gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg }]}>
      <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.sm }]}>
        <Icon name={text.icon} size={20} tone="primary" />
      </View>
      <View style={styles.texts}>
        <Text variant="headline">{t(text.title)}</Text>
        <Text variant="footnote" tone="secondary">
          {detail}
        </Text>
      </View>
      {empty ? null : (
        <Text variant="footnote" tone="secondary" style={styles.size}>
          {size}
        </Text>
      )}
      <Icon
        name={category.complete ? 'checkmark-circle' : 'alert-circle'}
        size={22}
        tone={category.complete ? 'success' : 'warning'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1 },
  size: { textAlign: 'right' },
});
