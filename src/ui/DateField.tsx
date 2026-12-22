import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { createElement, useState, type ChangeEvent, type CSSProperties, type MouseEvent } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { LOCALE, t } from '@/i18n';

import { a11yState } from './a11y';
import { Button } from './Button';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export type DateFieldMode = 'date' | 'time' | 'datetime';

export interface DateFieldProps {
  label?: string;
  /** Date choisie, lue dans le fuseau du téléphone (`null` = rien de choisi). */
  value: Date | null;
  /** Reçoit la date choisie (secondes à zéro ; minuit pour le mode `date`). */
  onChange: (date: Date) => void;
  /** `date` (défaut), `time` ou `datetime`. */
  mode?: DateFieldMode;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Texte affiché tant que rien n'est choisi (par défaut « Choisir une date »…). */
  placeholder?: string;
  error?: string;
  helper?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Deux dates côte à côte : « ven. 12 févr. », sans l'année ni la flèche. L'annonce VoiceOver reste complète. */
  short?: boolean;
  /** Sans cadre ni icône, la date en gras : pour une carte qui réunit deux dates. Va avec `short`. */
  bare?: boolean;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Texte français de la valeur, ex. « mer. 12 mai 2027 à 08:30 ». */
export function formatDateFieldValue(date: Date, mode: DateFieldMode): string {
  let day: string;
  let time: string;
  try {
    day = date.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
    time = date.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  } catch {
    // Moteur sans prise en charge des langues : format numérique simple.
    day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
    time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  if (mode === 'date') return day;
  if (mode === 'time') return time;
  return t('common.ui.dateTimeAt', { date: day, time });
}

/** Met la date au format attendu par un champ HTML (`2027-05-12`, `08:30`, `2027-05-12T08:30`). */
function toInputValue(date: Date, mode: DateFieldMode): string {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (mode === 'date') return day;
  if (mode === 'time') return time;
  return `${day}T${time}`;
}

/** « ven. 12 févr. » */
function shortDate(date: Date): string {
  try {
    return date.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return formatDateFieldValue(date, 'date');
  }
}

function fromInputValue(text: string, mode: DateFieldMode, base: Date): Date | null {
  if (mode === 'time') {
    const match = /^(\d{2}):(\d{2})/.exec(text);
    if (!match) return null;
    const next = new Date(base);
    next.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return next;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(text);
  if (!match) return null;
  const hasTime = mode === 'datetime' && match[4] !== undefined;
  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    hasTime ? Number(match[4]) : 0,
    hasTime ? Number(match[5]) : 0,
    0,
    0,
  );
}

/** Même forme de résultat sur toutes les plateformes : pas de secondes, minuit en mode `date`. */
function normalize(date: Date, mode: DateFieldMode): Date {
  const next = new Date(date);
  if (mode === 'date') next.setHours(0, 0, 0, 0);
  else next.setSeconds(0, 0);
  return next;
}

function clamp(date: Date, minimum?: Date, maximum?: Date): Date {
  if (minimum && date.getTime() < minimum.getTime()) return new Date(minimum);
  if (maximum && date.getTime() > maximum.getTime()) return new Date(maximum);
  return date;
}

/**
 * Champ de date et/ou d'heure. Sur iPhone : le sélecteur natif dans une
 * feuille avec un bouton « Valider ». Sur Android : les fenêtres natives.
 * Sur le web : le sélecteur du navigateur.
 */
export function DateField({
  label,
  value,
  onChange,
  mode = 'date',
  minimumDate,
  maximumDate,
  placeholder,
  error,
  helper,
  disabled = false,
  short = false,
  bare = false,
  style,
  testID,
}: DateFieldProps) {
  const theme = useTheme();
  const { colors, spacing, radius, typography } = theme;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(() => value ?? new Date());

  const defaultPlaceholder =
    mode === 'date' ? t('common.ui.chooseDate') : mode === 'time' ? t('common.ui.chooseTime') : t('common.ui.chooseDateTime');
  const shownPlaceholder = placeholder ?? defaultPlaceholder;
  const display = value ? formatDateFieldValue(value, mode) : shownPlaceholder;
  const shown = value && short && mode === 'date' ? shortDate(value) : display;
  const startingDate = () => clamp(value ?? new Date(), minimumDate, maximumDate);
  const emit = (date: Date) => onChange(normalize(date, mode));

  const openAndroid = () => {
    const base = startingDate();
    try {
      if (mode === 'time') {
        DateTimePickerAndroid.open({
          value: base,
          mode: 'time',
          is24Hour: true,
          onValueChange: (_event, picked) => emit(picked),
        });
        return;
      }
      DateTimePickerAndroid.open({
        value: base,
        mode: 'date',
        minimumDate,
        maximumDate,
        onValueChange: (_event, pickedDay) => {
          if (mode === 'date') {
            emit(pickedDay);
            return;
          }
          // Date + heure : Android n'a pas de sélecteur combiné, on enchaîne les deux fenêtres.
          const withTime = new Date(pickedDay);
          withTime.setHours(base.getHours(), base.getMinutes(), 0, 0);
          DateTimePickerAndroid.open({
            value: withTime,
            mode: 'time',
            is24Hour: true,
            onValueChange: (_timeEvent, pickedTime) => emit(pickedTime),
          });
        },
      });
    } catch (pickerError) {
      console.warn('[DateField] sélecteur de date indisponible', pickerError);
    }
  };

  const press = () => {
    if (Platform.OS === 'android') {
      openAndroid();
      return;
    }
    setDraft(startingDate());
    setOpen(true);
  };

  const confirm = () => {
    emit(draft);
    setOpen(false);
  };

  const borderColor = error ? colors.danger : colors.border;
  const iconName = mode === 'time' ? 'time-outline' : 'calendar-outline';

  // Web : un vrai champ HTML, transparent, recouvre notre champ. Le navigateur ouvre son
  // propre sélecteur et l'on continue d'afficher la date en français en dessous.
  const webInput =
    Platform.OS === 'web'
      ? createElement('input', {
          type: mode === 'date' ? 'date' : mode === 'time' ? 'time' : 'datetime-local',
          value: value ? toInputValue(value, mode) : '',
          min: minimumDate && mode !== 'time' ? toInputValue(minimumDate, mode) : undefined,
          max: maximumDate && mode !== 'time' ? toInputValue(maximumDate, mode) : undefined,
          disabled,
          'aria-label': label ?? shownPlaceholder,
          'data-testid': testID,
          onChange: (event: ChangeEvent<HTMLInputElement>) => {
            const next = fromInputValue(event.target.value, mode, value ?? new Date());
            if (next) emit(next);
          },
          onClick: (event: MouseEvent<HTMLInputElement>) => {
            try {
              event.currentTarget.showPicker();
            } catch {
              // navigateur ancien : le champ reste utilisable au clavier
            }
          },
          style: WEB_INPUT_STYLE,
        })
      : null;

  const fieldStyle: StyleProp<ViewStyle> = [
    styles.field,
    {
      backgroundColor: colors.surface,
      borderColor,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      gap: spacing.sm,
    },
    bare ? styles.bare : null,
    disabled ? styles.disabled : null,
  ];

  const fieldContent = (
    <>
      {bare ? null : <Icon name={iconName} size={20} tone="secondary" />}
      <Text
        numberOfLines={1}
        weight={bare ? 'semibold' : undefined}
        tone={value ? 'default' : bare ? 'primary' : 'tertiary'}
        style={[styles.value, { fontSize: typography.body.fontSize + (bare ? 1 : 0) }]}>
        {shown}
      </Text>
      {short ? null : <Icon name="chevron-down" size={16} tone="tertiary" />}
    </>
  );

  return (
    <View style={[{ gap: bare ? 0 : spacing.xs + 2 }, style]}>
      {label ? (
        <Text variant="subhead" weight="medium" tone="secondary">
          {label}
        </Text>
      ) : null}
      {Platform.OS === 'web' ? (
        <View style={fieldStyle}>
          {fieldContent}
          {webInput}
        </View>
      ) : (
        <Pressable
          onPress={press}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={label ? `${label}, ${display}` : display}
          {...a11yState({ disabled })}
          testID={testID}
          style={({ pressed }) => [fieldStyle, pressed ? { borderColor: colors.primary } : null]}>
          {fieldContent}
        </Pressable>
      )}
      {error ? (
        <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : helper ? (
        <Text variant="footnote" tone="secondary">
          {helper}
        </Text>
      ) : null}
      {Platform.OS === 'ios' ? (
        <Sheet
          visible={open}
          onClose={() => setOpen(false)}
          title={label ?? shownPlaceholder}
          footer={<Button title={t('common.ui.confirm')} onPress={confirm} fullWidth />}>
          <View style={styles.picker}>
            <DateTimePicker
              value={draft}
              mode={mode}
              // Calendrier pour une date, roues pour une heure seule.
              display={mode === 'time' ? 'spinner' : 'inline'}
              locale={LOCALE}
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              themeVariant={theme.dark ? 'dark' : 'light'}
              accentColor={colors.primary}
              onValueChange={(_event, picked) => setDraft(picked)}
            />
          </View>
        </Sheet>
      ) : null}
    </View>
  );
}

const WEB_INPUT_STYLE: CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  margin: 0,
  padding: 0,
  border: 'none',
  opacity: 0,
  cursor: 'pointer',
};

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 12, borderWidth: 1.5 },
  bare: { minHeight: 36, paddingVertical: 4, paddingHorizontal: 0, borderWidth: 0, backgroundColor: 'transparent' },
  value: { flex: 1 },
  disabled: { opacity: 0.6 },
  picker: { alignItems: 'center' },
});
