import { StyleSheet, View } from 'react-native';

import type { BookingDate } from '@/domain/bookingImport';
import { formatDayShort } from '@/domain/dates';
import type { ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { Chip, Icon, Text, useTheme } from '@/ui';

export interface DateChoicesProps {
  choices: readonly BookingDate[];
  selected: ISODate | null;
  onChoose: (choice: BookingDate) => void;
}

/** Plusieurs dates écrites sur le billet (achat, concert…) : on demande laquelle est la bonne au lieu de deviner. */
export function DateChoices({ choices, selected, onChoose }: DateChoicesProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm, marginTop: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.warningSoft }} accessibilityRole="radiogroup" testID="date-choices">
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Icon name="calendar-outline" size={20} color={colors.warning} />
        <Text weight="semibold" style={styles.flex}>
          {t('tickets.dates.which')}
        </Text>
      </View>
      <View style={[styles.row, styles.wrap, { gap: spacing.sm }]}>
        {choices.map((choice) => (
          <Chip
            key={choice.date}
            label={[`${formatDayShort(choice.date)} ${choice.date.slice(0, 4)}`, choice.time].filter(Boolean).join(' · ')}
            selected={choice.date === selected}
            onPress={() => onChoose(choice)}
            testID={`date-choice-${choice.date}`}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  flex: { flex: 1 },
});
