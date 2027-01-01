import { StyleSheet, View } from 'react-native';

import { ENTRY_RULES_CHECKED_ON } from '@/data/entryRules';
import { formatMonthYear } from '@/domain/dates';
import type { EntryInfo } from '@/domain/entryRules';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { Button, Icon, IconTile, PressableScale, Text, useTheme, useToast } from '@/ui';

export interface EntryDocsContentProps {
  info: EntryInfo;
  /** `page` : écran « Papiers », écrit en grand pour être montré au guichet. */
  size?: 'sheet' | 'page';
}

/** Pièce demandée, précisions, démarche en ligne (lien officiel), date du relevé et source. */
export function EntryDocsContent({ info, size = 'sheet' }: EntryDocsContentProps) {
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const { rule } = info;
  const big = size === 'page';
  const applyUrl = rule.authorization?.url;

  const open = async (url: string) => {
    if (!(await openOfficialLink(url))) toast.show(t('entry.linkFailed'), { tone: 'danger' });
  };

  return (
    <View style={{ gap: big ? spacing.lg : spacing.md }}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <IconTile icon={rule.document === 'passport' ? 'book' : 'id-card'} size={big ? 44 : 32} />
        <Text variant={big ? 'title2' : 'headline'} style={styles.flex} testID="entry-document">
          {t(`entry.document.${rule.document}`)}
        </Text>
      </View>
      {rule.notes.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          {rule.notes.map((note) => (
            <View key={note} style={[styles.row, styles.top, { gap: spacing.sm }]}>
              <Icon name="checkmark-circle" size={big ? 20 : 16} tone="primary" style={styles.bullet} />
              <Text variant={big ? 'body' : 'subhead'} style={styles.flex}>
                {note}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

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
            <Icon name="alert-circle" size={big ? 24 : 20} tone="accent" />
            <Text variant={big ? 'headline' : 'body'} weight="semibold" style={[styles.flex, { color: colors.text }]}>
              {t('entry.before', { name: rule.authorization.name })}
            </Text>
          </View>
          <Text variant={big ? 'body' : 'footnote'} style={{ color: colors.text }}>
            {rule.authorization.note}
          </Text>
          {applyUrl ? (
            <Button
              title={t('entry.apply')}
              icon="open-outline"
              onPress={() => open(applyUrl)}
              accessibilityLabel={t('entry.applyA11y', { name: rule.authorization.name })}
              testID="entry-apply"
            />
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: spacing.xs }}>
        <Text variant="footnote" tone="secondary">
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  bullet: { marginTop: 2 },
  link: { minHeight: 44 },
  flex: { flex: 1 },
});
