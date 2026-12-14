import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Icon, SoonBadge, Text, useTheme } from '@/ui';

/**
 * « Appel vidéo de groupe dans Escale » : prévu, mais impossible sans service en ligne ni compte.
 * On le dit clairement (pastille « Bientôt ») plutôt que de faire semblant.
 */
export function GroupCallSoonRow() {
  const { colors, spacing, radius } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${t('calls.group.title')}. ${t('common.soon')}. ${t('calls.group.body')}`}
      testID="call-group-soon"
      style={[
        styles.row,
        { gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderColor: colors.border },
      ]}>
      <Icon name="people-outline" size={22} tone="tertiary" />
      <View style={[styles.texts, { gap: spacing.xs }]}>
        <View style={[styles.titleLine, { gap: spacing.sm }]}>
          <Text variant="subhead" weight="semibold" tone="secondary" style={styles.title}>
            {t('calls.group.title')}
          </Text>
          <SoonBadge />
        </View>
        <Text variant="footnote" tone="secondary">
          {t('calls.group.body')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', borderWidth: StyleSheet.hairlineWidth },
  texts: { flex: 1 },
  titleLine: { flexDirection: 'row', alignItems: 'center' },
  title: { flexShrink: 1 },
});
