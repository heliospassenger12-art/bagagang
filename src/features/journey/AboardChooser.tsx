import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { JOURNEY_VEHICLES, type JourneyVehicle } from '@/domain/journey';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';

import { MOMENTS, WEATHERS, type SkyChoice, type SkyMoment, type SkyWeather } from './aboard';
import { VEHICLE_ICONS } from './journeyDisplay';

const MOMENT_ICONS: Record<SkyMoment, IconName> = { sunrise: 'partly-sunny-outline', day: 'sunny-outline', sunset: 'partly-sunny', night: 'moon-outline' };
const WEATHER_ICONS: Record<SkyWeather, IconName> = { clear: 'sunny-outline', clouds: 'cloud-outline', rain: 'rainy-outline', snow: 'snow-outline' };

type Group = 'vehicle' | 'moment' | 'weather';
interface Option {
  id: string;
  icon: IconName;
  label: string;
  on: boolean;
  choose: () => void;
}

export interface AboardChooserProps {
  vehicle: JourneyVehicle;
  /** Ce que l'on voit en ce moment. */
  shown: { moment: SkyMoment; weather: SkyWeather };
  choice: SkyChoice;
  onVehicle: (vehicle: JourneyVehicle) => void;
  onChoice: (choice: SkyChoice) => void;
}

function Cell({ icon, label, a11yLabel, on, onPress, testID }: { icon: IconName; label: string; a11yLabel?: string; on: boolean; onPress: () => void; testID: string }) {
  const { colors, radius } = useTheme();
  const tone = on ? colors.primary : colors.textSecondary;
  return (
    <PressableScale
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      {...a11yState({ selected: on })}
      style={[styles.cell, { borderRadius: radius.md, backgroundColor: on ? colors.primarySoft : 'transparent' }]}
      testID={testID}>
      <Icon name={icon} size={21} color={tone} />
      <Text variant="caption" weight="medium" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: tone }}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Dans l'exemple seulement : en quoi, à quelle heure et par quel temps. Trois boutons ; chacun ouvre sa rangée de choix. */
export function AboardChooser({ vehicle, shown, choice, onVehicle, onChoice }: AboardChooserProps) {
  const { colors, spacing } = useTheme();
  const [open, setOpen] = useState<Group | null>(null);
  const groups: Record<Group, Option[]> = {
    vehicle: JOURNEY_VEHICLES.map((id) => ({ id, icon: VEHICLE_ICONS[id], label: t(`journey.vehicle.${id}`), on: id === vehicle, choose: () => onVehicle(id) })),
    moment: MOMENTS.map((id) => ({ id, icon: MOMENT_ICONS[id], label: t(`journey.aboard.moment.${id}`), on: id === shown.moment, choose: () => onChoice({ ...choice, moment: id }) })),
    weather: WEATHERS.map((id) => ({ id, icon: WEATHER_ICONS[id], label: t(`journey.aboard.weather.${id}`), on: id === shown.weather, choose: () => onChoice({ ...choice, weather: id }) })),
  };
  return (
    <View style={{ gap: spacing.xs }} testID="aboard-chooser">
      {open ? (
        <Animated.View key={open} entering={FadeInDown.duration(160)} style={[styles.row, { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingBottom: spacing.xs }]}>
          {groups[open].map(({ id, icon, label, on, choose }) => (
            <Cell key={id} icon={icon} label={label} on={on} onPress={choose} testID={`aboard-${id}`} />
          ))}
        </Animated.View>
      ) : null}
      <View style={styles.row}>
        {(['vehicle', 'moment', 'weather'] as const).map((group) => {
          const now = groups[group].find(({ on }) => on)!;
          return (
            <Cell
              key={group}
              icon={now.icon}
              label={t(`journey.aboard.${group}Title`)}
              a11yLabel={t('journey.aboard.change', { what: t(`journey.aboard.${group}Title`), now: now.label })}
              on={open === group}
              onPress={() => setOpen(open === group ? null : group)}
              testID={`aboard-choose-${group}`}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  cell: { flex: 1, minWidth: 0, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 4 },
});
