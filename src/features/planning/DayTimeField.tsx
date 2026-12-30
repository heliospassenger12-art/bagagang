import { useState } from 'react';
import { View } from 'react-native';

import { t } from '@/i18n';
import { DateField, useTheme } from '@/ui';

export interface DayTimeFieldProps {
  label: string;
  value: Date | null;
  /** Heure connue ? Sinon seul le JOUR de `value` compte. */
  timed: boolean;
  onChange: (value: Date, timed: boolean) => void;
  /** Où ouvrir le calendrier quand rien n'est choisi. */
  openAt?: Date | null;
  placeholder?: string;
  error?: string;
  helper?: string;
  testID: string;
}

/** Le jour de `day`, à l'heure de `time`. */
function at(day: Date, time: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes(), 0, 0);
}

/**
 * Jour et heure d'une étape. D'habitude un seul champ ; quand on ne sait que le jour (réservation importée), l'heure a le sien,
 * vide : « Heure à préciser », jamais « 00:00 ».
 */
export function DayTimeField({ label, value, timed, onChange, openAt, placeholder, error, helper, testID }: DayTimeFieldProps) {
  const { spacing } = useTheme();
  // Deux champs à l'ouverture le restent : ils ne se réunissent pas sous le doigt au moment où l'on donne l'heure.
  const [split] = useState(value !== null && !timed);
  if (!split) {
    return (
      <DateField
        label={label}
        mode="datetime"
        value={value}
        openAt={openAt}
        onChange={(date) => onChange(date, true)}
        placeholder={placeholder}
        error={error}
        helper={helper}
        testID={testID}
      />
    );
  }
  return (
    <View style={{ gap: spacing.md }}>
      <DateField label={label} mode="date" value={value} openAt={openAt} onChange={(date) => onChange(timed && value ? at(date, value) : date, timed)} placeholder={placeholder} error={error} helper={helper} testID={testID} />
      {value ? (
        <DateField label={t('planning.form.timeLabel')} mode="time" value={timed ? value : null} onChange={(time) => onChange(at(value, time), true)} placeholder={t('planning.timeMissing')} testID={`${testID}-time`} />
      ) : null}
    </View>
  );
}
