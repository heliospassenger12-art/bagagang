import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { EarthLine } from '@/earth/protocol';
import { t } from '@/i18n';
import { useNordic, useNordicAreas } from '@/services/trails';
import { Button, SectionHeader, Text, useTheme } from '@/ui';

import { kmPlain, searchOf, slopeColor, zoneName, type TrailParams } from './trailLook';
import { TrailMap } from './TrailMap';
import { TrailLinks } from './TrailParts';
import { TrailShell } from './TrailShell';
import { useTrailTrip } from './useTrailTrip';

const COLORS = ['c0', 'c1', 'c2', 'c3'] as const;
const NO_PINS = [] as const;

/** Un domaine de ski de fond : ses pistes dans leur couleur, et leur liste. */
export function NordicScreen() {
  const { id = '' } = useLocalSearchParams<TrailParams>();
  const { spacing } = useTheme();
  const areas = useNordicAreas();
  const page = useNordic(id);
  const area = areas.data?.find((one) => one.id === id);
  const { ctx, busy, create, add } = useTrailTrip();
  const lines = useMemo<EarthLine[]>(() => page.data?.ways.map(({ line, color }, at) => ({ id: `way-${at}`, points: line, color: slopeColor(color), width: 3.5 })) ?? [], [page.data]);
  const name = area?.name ?? '';
  const country = area?.country ?? (/^[a-z]{2}-/.test(id) ? '' : 'FR');
  const plan = { kind: 'nordic', name, stages: [], sleeping: 'inside' } as const;
  return (
    <TrailShell kind="nordic" title={name || t('trails.kinds.nordic')} subtitle={[t('trails.kinds.nordic'), area && country !== 'FR' ? zoneName(country) : ''].filter(Boolean).join(' · ')} page={page} countries={country ? [country] : undefined} testID="nordic-screen">
      {page.data ? (
        <>
          <TrailMap name={name} lines={lines} pins={NO_PINS} france={country === 'FR'} />
          {ctx ? <Button title={t('trails.addTrek')} icon="briefcase-outline" loading={busy} onPress={() => add(plan)} fullWidth testID="nordic-add" /> : name ? <Button title={t('trails.create')} icon="airplane-outline" onPress={() => create(area?.base ?? name, country, plan)} fullWidth testID="nordic-create" /> : null}
          {page.data.loops.length ? (
            <View style={{ gap: spacing.sm }}>
              <SectionHeader title={t('trails.loops')} />
              {page.data.loops.map((loop, at) => {
                const key = COLORS[loop.color];
                return (
                  <View key={`${loop.name}-${at}`} style={[styles.row, { gap: spacing.md }]} accessible>
                    <View style={[styles.dot, { backgroundColor: slopeColor(loop.color) }]} />
                    <Text style={styles.flex}>{loop.name}</Text>
                    <Text weight="semibold">{key ? t('trails.loopFacts', { color: t(`trails.color.${key}`), km: kmPlain(loop.km) }) : t('trails.km', { value: kmPlain(loop.km) })}</Text>
                  </View>
                );
              })}
            </View>
          ) : null}
          <TrailLinks links={[{ title: t('trails.nordicSite'), icon: 'search-outline', url: searchOf('domaine nordique ski de fond plan des pistes ouverture', name, country && country !== 'FR' ? zoneName(country) : ''), testID: 'nordic-search' }]} />
          <Text variant="caption" tone="secondary">
            {t('trails.sourceNordic')}
          </Text>
        </>
      ) : null}
    </TrailShell>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 36 }, dot: { width: 20, height: 20, borderRadius: 10 }, flex: { flex: 1 } });
