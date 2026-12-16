import { View } from 'react-native';

import { DESTINATION_COUNTRIES } from '@/data/destinations';
import type { EntryInfo } from '@/domain/entryRules';
import { t } from '@/i18n';
import { Button, Sheet, Text, useTheme } from '@/ui';

import { EntryDocsContent } from './EntryDocsContent';

export interface EntryDocsSheetProps {
  visible: boolean;
  onClose: () => void;
  info: EntryInfo;
  /** Juste après la création : rappelle où retrouver ces infos. */
  showWhereLater?: boolean;
}

/** Fenêtre « Papiers d'entrée » : s'ouvre dès la destination validée. */
export function EntryDocsSheet({ visible, onClose, info, showWhereLater = false }: EntryDocsSheetProps) {
  const { spacing } = useTheme();
  const country = DESTINATION_COUNTRIES[info.country]?.name ?? info.country;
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
        <EntryDocsContent info={info} />
        {showWhereLater ? (
          <Text variant="footnote" tone="secondary">
            {t('entry.later')}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}
