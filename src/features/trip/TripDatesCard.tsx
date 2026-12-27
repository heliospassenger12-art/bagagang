import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { diffDays, formatDayLong, formatDayShort } from '@/domain/dates';
import type { ISODate } from '@/domain/types';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { Card, Text, useTheme } from '@/ui';

import { closeRange, dropEnd, openRange, pickDay, type RangeDraft, type RangeSide } from './dateRange';
import { TripDatesSheet } from './TripDatesSheet';

export interface TripDatesCardProps {
  startDate: ISODate | null;
  endDate: ISODate | null;
  startError?: string;
  endError?: string;
  /** Aller simple : « Retour » dit « Pas prévu ». */
  oneWay?: boolean;
  /** `end: null` : pas de retour prévu. */
  onChange: (dates: { start: ISODate; end: ISODate | null }) => void;
}

/** Le temps de voir la plage dessinée avant que le calendrier se ferme. */
const CLOSE_DELAY = 320;

/** Départ, retour, et le nombre de nuits entre les deux, dans une seule carte. Un seul calendrier pour les deux. */
export function TripDatesCard({ startDate, endDate, startError, endError, oneWay = false, onChange }: TripDatesCardProps) {
  const { colors, spacing } = useTheme();
  const nights = startDate && endDate ? diffDays(startDate, endDate) : 0;
  const [open, setOpen] = useState(false);
  // Change à chaque ouverture : le calendrier repart du bon mois.
  const [session, setSession] = useState(0);
  const [draft, setDraft] = useState(() => openRange(startDate, endDate, 'start'));
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (closing.current) clearTimeout(closing.current);
  }, []);

  const start = (side: RangeSide) => {
    if (closing.current) clearTimeout(closing.current);
    closing.current = null;
    setDraft(openRange(startDate, endDate, side));
    setSession((value) => value + 1);
    setOpen(true);
  };
  const keep = (next: RangeDraft, previousEnd: ISODate | null = null) => {
    const dates = closeRange(next, previousEnd);
    if (dates) onChange(dates);
  };
  /** `done` : le bouton du bas, qui dit « Sans date de retour ». La croix garde le retour déjà choisi. */
  const close = (done: boolean) => {
    // Plage complète : déjà enregistrée, la fermeture est seulement avancée.
    if (closing.current) clearTimeout(closing.current);
    else keep(draft, done ? null : endDate);
    closing.current = null;
    setOpen(false);
  };
  const touch = (day: ISODate) => {
    if (closing.current) return;
    const { draft: next, done } = pickDay(draft, day);
    haptics.selection();
    setDraft(next);
    if (!done) return;
    keep(next);
    closing.current = setTimeout(() => {
      closing.current = null;
      setOpen(false);
    }, CLOSE_DELAY);
  };

  const side = (which: RangeSide, label: string, date: ISODate | null, error: string | undefined, empty = t('trip.form.datePlaceholder')) => (
    <Pressable
      onPress={() => start(which)}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${date ? formatDayLong(date) : empty}`}
      style={styles.side}
      testID={which === 'start' ? 'trip-start' : 'trip-end'}>
      <Text variant="subhead" weight="medium" tone="secondary">
        {label}
      </Text>
      <Text variant="headline" tone={date ? 'default' : 'primary'} numberOfLines={1}>
        {date ? formatDayShort(date) : empty}
      </Text>
      {error ? (
        <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </Pressable>
  );

  return (
    <Card>
      <View style={[styles.row, { gap: spacing.md }]}>
        {side('start', t('trip.form.leave'), startDate, startError)}
        <View style={styles.middle}>
          {nights > 0 ? (
            <View style={[styles.nights, { backgroundColor: colors.primarySoft }]}>
              <Text variant="caption" weight="semibold" tone="primary" numberOfLines={1}>
                {tn('roadtrip.nightsCount', nights)}
              </Text>
            </View>
          ) : (
            <View style={[styles.line, { backgroundColor: colors.border }]} />
          )}
        </View>
        {side('end', t('trip.form.comeBack'), endDate, endError, oneWay ? t('trip.form.noReturn') : undefined)}
      </View>
      <TripDatesSheet key={session} visible={open} draft={draft} onDay={touch} onSide={(picking) => setDraft({ ...draft, picking })} onNoReturn={() => setDraft(dropEnd(draft))} onDone={() => close(true)} onClose={() => close(false)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, minHeight: 56, justifyContent: 'center', gap: 4 },
  middle: { alignItems: 'center', justifyContent: 'center' },
  nights: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  line: { width: 1, height: 40 },
});
