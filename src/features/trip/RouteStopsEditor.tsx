import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatDayShort } from '@/domain/dates';
import type { Destination } from '@/domain/destinations';
import {
  datedStops,
  formatRoute,
  mainDestination,
  MAX_ROUTE_STOPS,
  MAX_STOP_NAME,
  moveStop,
  nightsBalance,
  parseRoute,
  stepNights,
  type RouteStop,
} from '@/domain/roadTrip';
import type { ISODate } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Button, IconButton, Text, useTheme } from '@/ui';

import { DestinationField } from './DestinationField';

interface Row extends RouteStop {
  id: number;
}

// Numéro de ligne : il ne sert qu'à React pour suivre une étape quand on la déplace.
let lastRowId = 0;

function toRows(text: string): Row[] {
  const stops = parseRoute(text);
  const first = mainDestination(text).trim();
  const base: RouteStop[] = stops.length > 0 ? stops : [{ name: first, nights: null }, { name: '', nights: null }];
  return base.map((stop) => ({ ...stop, id: (lastRowId += 1) }));
}

export interface RouteStopsEditorProps {
  /** Texte de la destination (« Lisbonne (2 nuits) → Porto »). */
  value: string;
  error?: string;
  startDate: ISODate | null;
  endDate: ISODate | null;
  onChangeText: (text: string) => void;
  /** La PREMIÈRE étape est une ville connue : elle règle fuseau et devise. */
  onRecognized: (destination: Destination) => void;
}

/** Étapes d'un road trip : nom, nuits, ordre. Elles sont écrites dans la destination du voyage. */
export function RouteStopsEditor({ value, error, startDate, endDate, onChangeText, onRecognized }: RouteStopsEditorProps) {
  const { colors, spacing, radius } = useTheme();
  const emitted = useRef(value);
  const [rows, setRows] = useState<Row[]>(() => toRows(value));

  // La destination a changé ailleurs (import d'une réservation) : on repart de ce texte.
  useEffect(() => {
    if (value === emitted.current) return;
    emitted.current = value;
    setRows(toRows(value));
  }, [value]);

  const change = (next: Row[]) => {
    setRows(next);
    const text = formatRoute(next);
    emitted.current = text;
    onChangeText(text);
  };

  const named = useMemo(() => rows.filter((row) => row.name.trim() !== ''), [rows]);
  const dated = useMemo(() => datedStops(named, startDate), [named, startDate]);
  const balance = useMemo(() => nightsBalance(named, startDate, endDate), [named, startDate, endDate]);
  const showBalance = balance !== null && named.length >= 2 && named.some((row) => row.nights !== null);

  return (
    <View style={{ gap: spacing.sm }} testID="route-stops">
      {rows.map((row, index) => {
        const position = named.indexOf(row);
        const arrival = position >= 0 ? (dated[position]?.arrival ?? null) : null;
        return (
          <View
            key={row.id}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm }]}>
            <View style={[styles.row, { gap: spacing.xs }]}>
              <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                <Text variant="footnote" weight="bold" tone="inverse">
                  {index + 1}
                </Text>
              </View>
              <Text variant="subhead" weight="medium" tone="secondary" style={styles.flex}>
                {t('roadtrip.stop', { n: index + 1 })}
              </Text>
              <IconButton
                icon="arrow-up"
                size="sm"
                onPress={() => change(moveStop(rows, index, -1))}
                disabled={index === 0}
                accessibilityLabel={t('roadtrip.moveUp', { n: index + 1 })}
                testID={`route-stop-up-${index}`}
              />
              <IconButton
                icon="arrow-down"
                size="sm"
                onPress={() => change(moveStop(rows, index, 1))}
                disabled={index === rows.length - 1}
                accessibilityLabel={t('roadtrip.moveDown', { n: index + 1 })}
                testID={`route-stop-down-${index}`}
              />
              <IconButton
                icon="close"
                size="sm"
                onPress={() => change(rows.filter((item) => item.id !== row.id))}
                disabled={rows.length <= 2}
                accessibilityLabel={t('roadtrip.remove', { n: index + 1 })}
                testID={`route-stop-remove-${index}`}
              />
            </View>
            <DestinationField
              label={t('roadtrip.stop', { n: index + 1 })}
              hideLabel
              placeholder={t('roadtrip.stopPlaceholder')}
              maxLength={MAX_STOP_NAME}
              value={row.name}
              others={named.filter((item) => item !== row).map((item) => item.name)}
              onChangeText={(name) => change(rows.map((item) => (item.id === row.id ? { ...item, name } : item)))}
              onRecognized={(destination) => {
                if (index === 0) onRecognized(destination);
              }}
              testID={`route-stop-${index}`}
            />
            <View style={[styles.row, { gap: spacing.sm }]}>
              <View style={styles.flex}>
                <Text variant="callout" weight="semibold">
                  {t('roadtrip.nights')}
                </Text>
                {arrival ? (
                  <Text variant="footnote" tone="secondary">
                    {t('roadtrip.arrival', { day: formatDayShort(arrival) })}
                  </Text>
                ) : null}
              </View>
              <IconButton
                icon="remove"
                size="sm"
                filled
                onPress={() => change(rows.map((item) => (item.id === row.id ? { ...item, nights: stepNights(item.nights, -1) } : item)))}
                disabled={row.nights === null}
                accessibilityLabel={t('roadtrip.fewer')}
                testID={`route-stop-fewer-${index}`}
              />
              <Text
                variant="headline"
                style={styles.count}
                accessibilityLabel={row.nights === null ? t('roadtrip.undecided') : tn('roadtrip.nightsCount', row.nights)}
                testID={`route-stop-nights-${index}`}>
                {row.nights === null ? '–' : String(row.nights)}
              </Text>
              <IconButton
                icon="add"
                size="sm"
                filled
                onPress={() => change(rows.map((item) => (item.id === row.id ? { ...item, nights: stepNights(item.nights, 1) } : item)))}
                accessibilityLabel={t('roadtrip.more')}
                testID={`route-stop-more-${index}`}
              />
            </View>
          </View>
        );
      })}

      {error ? (
        <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite" testID="route-stops-error">
          {error}
        </Text>
      ) : null}
      {showBalance && balance ? (
        <Text variant="footnote" tone={balance.left === 0 ? 'success' : 'secondary'} accessibilityLiveRegion="polite" testID="route-balance">
          {balance.left > 0
            ? tn('roadtrip.balanceLeft', balance.left)
            : balance.left < 0
              ? tn('roadtrip.balanceOver', -balance.left)
              : t('roadtrip.balanceOk')}
        </Text>
      ) : null}
      {rows.length < MAX_ROUTE_STOPS ? (
        <Button
          title={t('roadtrip.add')}
          icon="add"
          variant="secondary"
          onPress={() => change([...rows, { id: (lastRowId += 1), name: '', nights: null }])}
          testID="route-stop-add"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  badge: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  count: { minWidth: 28, textAlign: 'center' },
});
