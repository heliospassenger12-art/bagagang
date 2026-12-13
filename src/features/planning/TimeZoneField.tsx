import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { COMMON_TIMEZONES, deviceTimeZone, formatTzOffset, timeZoneLabel } from '@/domain/dates';
import type { ISODateTime, TimeZone } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { Icon, SelectRow, Sheet, Text, useTheme } from '@/ui';

import { zoneFullLabel } from './planModel';

export interface TimeZoneFieldProps {
  label: string;
  value: TimeZone;
  onChange: (tz: TimeZone) => void;
  /** Instant servant à calculer les décalages affichés (heure d'été ou d'hiver). Par défaut : maintenant. */
  referenceIso?: ISODateTime;
  /** Fuseau du voyage : proposé en tête de liste. */
  tripTimezone?: TimeZone;
  helper?: string;
  testID?: string;
}

/**
 * Champ « fuseau horaire » : affiche la ville et le décalage, et ouvre une
 * feuille avec les fuseaux courants. Le fuseau du voyage et celui du téléphone
 * sont placés en tête : ce sont presque toujours eux que l'on cherche.
 */
export function TimeZoneField({ label, value, onChange, referenceIso, tripTimezone, helper, testID }: TimeZoneFieldProps) {
  const theme = useTheme();
  const { colors, radius, spacing, typography } = theme;
  const [open, setOpen] = useState(false);
  const reference = referenceIso ?? new Date().toISOString();
  const phoneTz = useMemo(() => deviceTimeZone(), []);

  const zones = useMemo(() => {
    const pinned = [tripTimezone, phoneTz, value].filter((tz): tz is TimeZone => !!tz);
    const ids = [...pinned, ...COMMON_TIMEZONES.map((zone) => zone.id)];
    return ids.filter((id, index) => ids.indexOf(id) === index);
  }, [tripTimezone, phoneTz, value]);

  const display = zoneFullLabel(reference, value);

  const tagFor = (tz: TimeZone): string => {
    const tags: string[] = [formatTzOffset(reference, tz)];
    if (tz === tripTimezone) tags.push(t('planning.zone.tripTag'));
    if (tz === phoneTz) tags.push(t('planning.zone.deviceTag'));
    return tags.join(' · ');
  };

  return (
    <View style={{ gap: spacing.xs + 2 }}>
      <Text variant="subhead" weight="medium" tone="secondary">
        {label}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${display}`}
        accessibilityHint={t('planning.zone.change')}
        testID={testID}
        style={({ pressed }) => [
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: pressed ? colors.primary : colors.border,
            borderRadius: radius.md,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
          },
        ]}>
        <Icon name="globe-outline" size={20} tone="secondary" />
        <Text numberOfLines={1} style={[styles.value, { fontSize: typography.body.fontSize }]}>
          {display}
        </Text>
        <Icon name="chevron-down" size={16} tone="tertiary" />
      </Pressable>
      {helper ? (
        <Text variant="footnote" tone="secondary">
          {helper}
        </Text>
      ) : null}
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('planning.zone.sheetTitle')} scroll padded={false}>
        <View accessibilityRole="radiogroup">
          {zones.map((tz) => (
            <SelectRow
              key={tz}
              kind="radio"
              title={timeZoneLabel(tz)}
              subtitle={tagFor(tz)}
              selected={tz === value}
              onPress={() => {
                haptics.selection();
                onChange(tz);
                setOpen(false);
              }}
              testID={testID ? `${testID}-option-${tz}` : undefined}
            />
          ))}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 12, borderWidth: 1.5 },
  value: { flex: 1 },
});
