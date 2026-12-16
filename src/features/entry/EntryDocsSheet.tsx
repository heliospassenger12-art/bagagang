import { StyleSheet, View } from 'react-native';

import { DESTINATION_COUNTRIES } from '@/data/destinations';
import { ENTRY_RULES_CHECKED_ON } from '@/data/entryRules';
import { formatMonthYear } from '@/domain/dates';
import type { EntryInfo } from '@/domain/entryRules';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { Button, Icon, PressableScale, Sheet, Text, useTheme, useToast } from '@/ui';

export interface EntryDocsSheetProps {
  visible: boolean;
  onClose: () => void;
  info: EntryInfo;
  /** Juste après la création : rappelle où retrouver ces infos. */
  showWhereLater?: boolean;
}

/** Fenêtre « Papiers d'entrée » : pièce demandée, démarche en ligne avec son lien officiel, source et date. */
export function EntryDocsSheet({ visible, onClose, info, showWhereLater = false }: EntryDocsSheetProps) {
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const { rule } = info;
  const country = DESTINATION_COUNTRIES[info.country]?.name ?? info.country;

  const open = async (url: string) => {
    if (!(await openOfficialLink(url))) toast.show(t('entry.linkFailed'), { tone: 'danger' });
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('entry.title')}
      scroll
      footer={<Button title={t('entry.ok')} onPress={onClose} testID="entry-ok" />}
      testID="entry-sheet">
      <View style={{ gap: spacing.md, paddingBottom: spacing.sm }}>
        <Text variant="footnote" tone="secondary">
          {t('entry.forCountry', { country })}
        </Text>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name={rule.document === 'passport' ? 'book' : 'id-card'} size={22} tone="primary" />
          <Text variant="headline" style={styles.flex} testID="entry-document">
            {t(`entry.document.${rule.document}`)}
          </Text>
        </View>
        {rule.notes.map((note) => (
          <View key={note} style={[styles.row, { gap: spacing.sm }]}>
            <Text variant="body" tone="secondary">
              •
            </Text>
            <Text variant="body" tone="secondary" style={styles.flex}>
              {note}
            </Text>
          </View>
        ))}

        {rule.authorization ? (
          <View
            style={{
              gap: spacing.sm,
              padding: spacing.md,
              borderRadius: radius.md,
              borderWidth: 1.5,
              borderColor: colors.accent,
              backgroundColor: colors.accentSoft,
            }}
            testID="entry-authorization">
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Icon name="alert-circle" size={20} tone="accent" />
              <Text variant="body" weight="semibold" style={styles.flex}>
                {t('entry.before', { name: rule.authorization.name })}
              </Text>
            </View>
            <Text variant="footnote">{rule.authorization.note}</Text>
            <Button
              title={t('entry.apply')}
              icon="open-outline"
              onPress={() => open(rule.authorization!.url)}
              accessibilityLabel={t('entry.applyA11y', { name: rule.authorization.name })}
              testID="entry-apply"
            />
          </View>
        ) : null}

        <Text variant="caption" tone="secondary">
          {t('entry.checked', { month: formatMonthYear(ENTRY_RULES_CHECKED_ON) })}
        </Text>
        <PressableScale
          onPress={() => open(rule.source)}
          accessibilityRole="link"
          accessibilityLabel={t('entry.sourceA11y')}
          testID="entry-source"
          style={[styles.row, styles.link, { gap: spacing.xs }]}>
          <Icon name="shield-checkmark-outline" size={16} tone="primary" />
          <Text variant="footnote" tone="primary" weight="semibold">
            {t('entry.source')}
          </Text>
        </PressableScale>
        {showWhereLater ? (
          <Text variant="footnote" tone="secondary">
            {t('entry.later')}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  link: { minHeight: 44 },
  flex: { flex: 1 },
});
