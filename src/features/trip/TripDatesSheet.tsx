import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDayLong, formatDayShort, formatMonthYear, monthName, todayISO } from '@/domain/dates';
import type { ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { a11yState, Button, IconButton, Sheet, Text, useTheme } from '@/ui';

import { monthOf, monthWeeks, type RangeDraft, type RangeSide } from './dateRange';

export interface TripDatesSheetProps {
  visible: boolean;
  draft: RangeDraft;
  onDay: (day: ISODate) => void;
  onSide: (side: RangeSide) => void;
  /** Retire le retour choisi : aller simple. */
  onNoReturn: () => void;
  /** Le bouton du bas. */
  onDone: () => void;
  /** Croix ou voile : ce qui est choisi est gardé. */
  onClose: () => void;
}

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const SIDES: readonly RangeSide[] = ['start', 'end'];

/** Le calendrier du voyage : il reste ouvert entre le départ et le retour. Toucher le mois permet d'en changer vite. */
export function TripDatesSheet({ visible, draft, onDay, onSide, onNoReturn, onDone, onClose }: TripDatesSheetProps) {
  const { spacing } = useTheme();
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('trip.dates.title')}
      // Le départ suffit : le bouton le dit, sans rien inventer pour le retour.
      footer={<Button title={t(draft.start && !draft.end ? 'trip.dates.noReturn' : 'common.ui.confirm')} onPress={onDone} disabled={!draft.start} fullWidth testID="trip-dates-done" />}
      testID="trip-dates">
      <View style={{ gap: spacing.md }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          {SIDES.map((side) => (
            <SideTab key={side} side={side} date={draft[side]} active={draft.picking === side} disabled={side === 'end' && !draft.start} onPress={() => onSide(side)} />
          ))}
        </View>
        <Calendar draft={draft} onDay={onDay} />
        {/* Un voyage déjà commencé, ou à ranger après coup, est permis : on prévient seulement. */}
        {draft.touched && draft.start && draft.start < todayISO() ? (
          <Text variant="footnote" tone="secondary" align="center" accessibilityLiveRegion="polite" testID="trip-dates-past">
            {t('trip.dates.past')}
          </Text>
        ) : null}
        {draft.end ? <Button title={t('trip.dates.noReturn')} variant="ghost" onPress={onNoReturn} fullWidth testID="trip-dates-no-return" /> : null}
      </View>
    </Sheet>
  );
}

/** « Départ · lun. 3 mai » : où l'on en est ; à toucher pour corriger ce côté. */
function SideTab({ side, date, active, disabled, onPress }: { side: RangeSide; date: ISODate | null; active: boolean; disabled: boolean; onPress: () => void }) {
  const { colors, radius, spacing } = useTheme();
  const label = t(side === 'start' ? 'trip.form.leave' : 'trip.form.comeBack');
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="tab"
      accessibilityLabel={`${label}, ${date ? formatDayLong(date) : t('trip.dates.toPick')}`}
      {...a11yState({ selected: active, disabled })}
      testID={`trip-dates-${side}`}
      style={[
        styles.side,
        { borderRadius: radius.md, paddingHorizontal: spacing.md, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primarySoft : colors.surface },
      ]}>
      <Text variant="caption" tone={active ? 'primary' : 'secondary'} weight="semibold">
        {label}
      </Text>
      <Text variant="body" weight="semibold" tone={date ? 'default' : 'tertiary'} numberOfLines={1}>
        {date ? formatDayShort(date) : t('trip.dates.toPick')}
      </Text>
    </Pressable>
  );
}

function Calendar({ draft, onDay }: { draft: RangeDraft; onDay: (day: ISODate) => void }) {
  const { colors, spacing } = useTheme();
  const today = todayISO();
  const [month, setMonth] = useState(() => monthOf((draft.picking === 'end' ? draft.end : null) ?? draft.start ?? today));
  // Choix rapide du mois (voyage lointain, ou déjà passé).
  const [byYear, setByYear] = useState(false);
  const move = (step: number) => setMonth(monthOf(month, step * (byYear ? 12 : 1)));
  const { start, end } = draft;

  return (
    <View style={styles.calendar}>
      <View style={styles.row}>
        <IconButton icon="chevron-back" onPress={() => move(-1)} accessibilityLabel={t(byYear ? 'trip.dates.previousYear' : 'trip.dates.previous')} testID="trip-dates-previous" />
        <Pressable onPress={() => setByYear(!byYear)} accessibilityRole="button" accessibilityLabel={t('trip.dates.pickMonth', { month: formatMonthYear(month) })} style={styles.month} testID="trip-dates-month">
          <Text variant="headline" align="center" style={styles.capital} accessibilityLiveRegion="polite">
            {byYear ? month.slice(0, 4) : formatMonthYear(month)}
          </Text>
        </Pressable>
        <IconButton icon="chevron-forward" onPress={() => move(1)} accessibilityLabel={t(byYear ? 'trip.dates.nextYear' : 'trip.dates.next')} testID="trip-dates-next" />
      </View>
      {byYear ? (
        <View style={[styles.months, { rowGap: spacing.sm }]}>
          {Array.from({ length: 12 }, (_, index) => {
            const value = `${month.slice(0, 4)}-${String(index + 1).padStart(2, '0')}-01`;
            const current = value === month;
            return (
              <Pressable
                key={value}
                onPress={() => {
                  setMonth(value);
                  setByYear(false);
                }}
                accessibilityRole="button"
                {...a11yState({ selected: current })}
                style={[styles.oneMonth, current ? { backgroundColor: colors.primarySoft } : null]}
                testID={`trip-dates-${value.slice(0, 7)}`}>
                <Text variant="callout" align="center" weight={current ? 'semibold' : undefined} tone={current ? 'primary' : 'default'} style={styles.capital}>
                  {monthName(index + 1)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <>
          <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
            {WEEKDAYS.map((day, index) => (
              <Text key={index} variant="caption" tone="tertiary" align="center" style={styles.flex}>
                {day}
              </Text>
            ))}
          </View>
          {monthWeeks(month).map((week, index) => (
            <View key={index} style={styles.row}>
              {week.map((day, column) => {
                if (!day) return <View key={column} style={styles.cell} />;
                const edge = day === start || day === end;
                const inside = start !== null && end !== null && day >= start && day <= end;
                const role = day === start ? `, ${t('trip.form.leave')}` : day === end ? `, ${t('trip.form.comeBack')}` : '';
                return (
                  <Pressable
                    key={column}
                    onPress={() => onDay(day)}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatDayLong(day)}${role}`}
                    {...a11yState({ selected: edge || inside })}
                    style={styles.cell}
                    testID={`day-${day}`}>
                    {/* La plage : une bande continue, qui s'arrête au milieu du départ et du retour. */}
                    {inside && start !== end ? (
                      <View style={[styles.band, { backgroundColor: colors.primarySoft, left: day === start ? '50%' : 0, right: day === end ? '50%' : 0 }]} />
                    ) : null}
                    <View style={[styles.disc, edge ? { backgroundColor: colors.primary } : day === today ? { borderWidth: 1.5, borderColor: colors.primary } : null]}>
                      <Text
                        variant="body"
                        align="center"
                        weight={edge ? 'bold' : undefined}
                        maxFontSizeMultiplier={1.3}
                        style={{ color: edge ? colors.onPrimary : day < today ? colors.textTertiary : colors.text }}>
                        {String(Number(day.slice(8)))}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  side: { flex: 1, minHeight: 56, justifyContent: 'center', borderWidth: 1.5 },
  // Six semaines au plus : la feuille ne change pas de hauteur d'un mois à l'autre.
  calendar: { minHeight: 336 },
  month: { flex: 1, minHeight: 44, justifyContent: 'center' },
  capital: { textTransform: 'capitalize' },
  months: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: 12 },
  oneMonth: { width: '33.33%', minHeight: 48, justifyContent: 'center', borderRadius: 12 },
  cell: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', top: 3, bottom: 3 },
  disc: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
