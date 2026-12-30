import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { t, type TKey } from '@/i18n';
import { NO_REMINDERS_HERE } from '@/services/calendar';
import { haptics } from '@/services/haptics';
import { Button, Card, Chip, Divider, Icon, IconButton, InfoButton, Sheet, Text, TextField, useTheme } from '@/ui';

import {
  REMINDER_PRESET_OFFSETS,
  reminderLine,
  removeReminder,
  upsertReminder,
  type ReminderDraft,
  type ReminderPresetOffset,
} from './planModel';

const PRESET_LABELS: Record<ReminderPresetOffset, TKey> = {
  0: 'planning.reminders.presets.m0',
  15: 'planning.reminders.presets.m15',
  30: 'planning.reminders.presets.m30',
  60: 'planning.reminders.presets.m60',
  120: 'planning.reminders.presets.m120',
  180: 'planning.reminders.presets.m180',
  1440: 'planning.reminders.presets.m1440',
  2880: 'planning.reminders.presets.m2880',
};

export interface RemindersEditorProps {
  value: ReminderDraft[];
  /** Appelé à chaque ajout ou retrait fait à la main. */
  onChange: (next: ReminderDraft[]) => void;
}

/**
 * Liste des rappels d'un événement dans le formulaire : chaque ligne
 * (« 3 h avant · Départ pour l’aéroport ») se retire d'un geste, et une feuille
 * permet d'en ajouter un (délai proposé + texte libre).
 */
export function RemindersEditor({ value, onChange }: RemindersEditorProps) {
  const { spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState<ReminderPresetOffset>(60);
  const [label, setLabel] = useState('');

  const openSheet = () => {
    // On propose d'abord un délai qui n'est pas déjà pris.
    const free = REMINDER_PRESET_OFFSETS.find(
      (preset) => preset >= 15 && !value.some((reminder) => reminder.offsetMinutes === preset),
    );
    setOffset(free ?? 60);
    setLabel('');
    setOpen(true);
  };

  const add = () => {
    haptics.light();
    onChange(upsertReminder(value, { offsetMinutes: offset, label: label.trim() || t('planning.reminders.defaultLabel') }));
    setOpen(false);
  };

  const alreadyThere = value.some((reminder) => reminder.offsetMinutes === offset);

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.titleRow}>
        <Text variant="headline">{t('planning.reminders.section')}</Text>
        <InfoButton
          title={t('planning.reminders.section')}
          lines={[t(NO_REMINDERS_HERE ? 'planning.reminders.siteHint' : 'planning.reminders.hint')]}
          testID="reminders-info"
        />
      </View>
      <Card elevated={false} padding="none">
        {value.length === 0 ? (
          <Text variant="subhead" tone="secondary" style={{ padding: spacing.lg }} testID="reminders-empty">
            {t('planning.reminders.empty')}
          </Text>
        ) : (
          value.map((reminder, index) => (
            <View key={reminder.offsetMinutes}>
              {index > 0 ? <Divider inset={spacing.lg} /> : null}
              <View
                style={[styles.row, { paddingLeft: spacing.lg, paddingRight: spacing.xs, gap: spacing.md }]}
                testID={`reminder-row-${reminder.offsetMinutes}`}>
                <Icon name="notifications-outline" size={20} tone="primary" />
                <Text variant="body" style={styles.flex}>
                  {reminderLine(reminder)}
                </Text>
                <IconButton
                  icon="close-circle-outline"
                  tone="secondary"
                  size="lg"
                  onPress={() => {
                    haptics.light();
                    onChange(removeReminder(value, reminder.offsetMinutes));
                  }}
                  accessibilityLabel={t('planning.reminders.remove', { label: reminderLine(reminder) })}
                  testID={`reminder-remove-${reminder.offsetMinutes}`}
                />
              </View>
            </View>
          ))
        )}
      </Card>
      <Button
        title={t('planning.reminders.add')}
        icon="add"
        variant="tonal"
        onPress={openSheet}
        style={styles.addButton}
        testID="reminder-add"
      />

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('planning.reminders.sheetTitle')}
        scroll
        footer={<Button title={t('planning.reminders.confirm')} onPress={add} fullWidth testID="reminder-confirm" />}>
        <View style={{ gap: spacing.lg }}>
          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="medium" tone="secondary">
              {t('planning.reminders.whenLabel')}
            </Text>
            <View style={[styles.chips, { gap: spacing.sm }]} accessibilityRole="radiogroup">
              {REMINDER_PRESET_OFFSETS.map((preset) => (
                <Chip
                  key={preset}
                  label={t(PRESET_LABELS[preset])}
                  selected={preset === offset}
                  onPress={() => {
                    haptics.selection();
                    setOffset(preset);
                  }}
                  testID={`reminder-preset-${preset}`}
                />
              ))}
            </View>
          </View>
          <TextField
            label={t('planning.reminders.labelLabel')}
            placeholder={t('planning.reminders.labelPlaceholder')}
            value={label}
            onChangeText={setLabel}
            maxLength={60}
            returnKeyType="done"
            onSubmitEditing={add}
            helper={alreadyThere ? t('planning.reminders.replaceNote') : undefined}
            testID="reminder-label"
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  addButton: { alignSelf: 'flex-start' },
});
