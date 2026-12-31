import { StyleSheet, View } from 'react-native';

import { formatDayLong } from '@/domain/dates';
import { seaLevelOf, type DaySea } from '@/domain/sea';
import type { DayWeather, WeatherKind } from '@/domain/weather';
import { t } from '@/i18n';
import { Icon, Text, useTheme, type IconName } from '@/ui';

const ICONS: Record<WeatherKind, IconName> = {
  sun: 'sunny-outline',
  cloud: 'partly-sunny-outline',
  fog: 'cloud-outline',
  drizzle: 'rainy-outline',
  rain: 'rainy-outline',
  snow: 'snow-outline',
  storm: 'thunderstorm-outline',
};
/** En dessous, on ne prend pas son parapluie : rien à dire. */
const WORTH_SAYING = 30;

/** « pluie 60 % » (ou « neige »), seulement quand cela change la façon de s'habiller ; « l'an dernier » au-delà des prévisions. */
function detailOf({ source, kind, rainChance }: DayWeather): string | null {
  if (source === 'lastYear') return t('weather.lastYear');
  if (rainChance === null || rainChance < WORTH_SAYING) return null;
  return t(kind === 'snow' ? 'weather.snowChance' : 'weather.rainChance', { percent: Math.round(rainChance) });
}

/** Le temps d'un jour : une icône, les deux températures, et la pluie s'il y en a. `onPhoto` : en blanc, sur la photo du voyage. */
export function WeatherPill({ weather, onPhoto = false, testID }: { weather: DayWeather; onPhoto?: boolean; testID: string }) {
  const { spacing } = useTheme();
  const max = weather.tMax === null ? '–' : Math.round(weather.tMax);
  const min = weather.tMin === null ? '–' : Math.round(weather.tMin);
  const detail = detailOf(weather);
  const source = t(weather.source === 'forecast' ? 'weather.forecast' : 'weather.lastYear');
  return (
    <View
      style={[styles.row, { gap: spacing.xs }]}
      accessible
      accessibilityLabel={`${t('weather.a11y', { day: formatDayLong(weather.day), kind: t(`weather.kind.${weather.kind}`), max, min, source })}${detail && weather.source === 'forecast' ? `, ${detail}` : ''}`}
      testID={testID}>
      <Icon name={ICONS[weather.kind]} size={18} tone={onPhoto ? 'inverse' : 'secondary'} />
      <Text variant={onPhoto ? 'subhead' : 'footnote'} weight={onPhoto ? 'medium' : undefined} tone={onPhoto ? 'inverse' : 'default'}>{`${max}° / ${min}°`}</Text>
      {detail ? (
        <Text variant={onPhoto ? 'subhead' : 'caption'} tone={onPhoto ? 'inverse' : 'secondary'}>
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

/** La mer d'un jour : l'eau et les vagues (voyage « Plage » ou « Bateau »). */
export function SeaPill({ sea, testID }: { sea: DaySea; testID: string }) {
  const { spacing } = useTheme();
  const source = t(sea.source === 'forecast' ? 'weather.forecast' : 'weather.lastYear');
  const level = seaLevelOf(sea.waveMax);
  const parts = [sea.waterTemp !== null ? t('weather.seaWater', { temp: Math.round(sea.waterTemp) }) : null, level ? t(`weather.seaLevel.${level}`) : null].filter(
    (part): part is string => !!part,
  );
  return (
    <View style={[styles.row, { gap: spacing.xs }]} accessible accessibilityLabel={t('weather.seaA11y', { text: parts.join(', '), source })} testID={testID}>
      <Icon name="water-outline" size={18} tone="secondary" />
      <Text variant="footnote">{parts.join(' · ')}</Text>
      <Text variant="caption" tone="tertiary">
        {source}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' } });
