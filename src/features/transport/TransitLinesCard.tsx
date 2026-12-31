import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import { formatDayLong } from '@/domain/dates';
import { TRANSIT_MODES, transitKey, transitLineRoute, type TransitLine, type TransitMode } from '@/domain/transitLines';
import { t, tn } from '@/i18n';
import { useIsOffline } from '@/services/network';
import { downloadTransitLines, loadPreparedLines, storedTransitLines, useTransitLines } from '@/services/transitLines';
import { Button, Card, CategoryTiles, Divider, Icon, InfoButton, PressableScale, Text, useTheme, useToast, type IconName, type Tone } from '@/ui';

const MODE_ICONS: Record<TransitMode, IconName> = {
  subway: 'subway-outline',
  light_rail: 'train-outline',
  tram: 'train-outline',
  funicular: 'trending-up-outline',
  monorail: 'train-outline',
  trolleybus: 'bus-outline',
  bus: 'bus-outline',
  ferry: 'boat-outline',
};
const MODE_TONES: Record<TransitMode, Tone> = {
  subway: 'primary',
  light_rail: 'accent',
  tram: 'success',
  funicular: 'warning',
  monorail: 'accent',
  trolleybus: 'accent',
  bus: 'accent',
  ferry: 'primary',
};
/** Lignes montrées avant « Tout voir ». */
const FIRST = 12;

/**
 * « Lignes de métro et de tram » : téléchargées depuis OpenStreetMap à la demande, puis gardées sur
 * le téléphone (elles se relisent sans réseau). Numéro, terminus et couleur seulement : ni horaires
 * ni prix. Seul le centre de la ville part.
 */
export function TransitLinesCard({ center, at }: { /** `null` : ville pas encore trouvée, ou introuvable. */ center: GeoPoint | null; /** « à Lyon », « en Corse ». */ at: string }) {
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const offline = useIsOffline();
  const entry = useTransitLines((state) => storedTransitLines(state, center));
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const [mode, setMode] = useState<TransitMode | 'all'>('all');

  const centerKey = center ? transitKey(center) : null;
  useEffect(() => {
    if (!centerKey || offline) return;
    const [latitude, longitude] = centerKey.split(',').map(Number);
    void loadPreparedLines({ latitude: latitude!, longitude: longitude! });
  }, [centerKey, offline]);

  const download = async () => {
    if (!center) return;
    setBusy(true);
    const status = await downloadTransitLines(center);
    setBusy(false);
    if (status !== 'ok') toast.show(t(status === 'offline' ? 'transport.lines.offline' : 'transport.lines.busy'));
  };

  const known = entry?.lines ?? [];
  const modes = TRANSIT_MODES.filter((candidate) => known.some((line) => line.mode === candidate));
  // Le mode choisi a pu disparaître après une mise à jour.
  const activeMode = mode !== 'all' && modes.includes(mode) ? mode : 'all';
  const lines = activeMode === 'all' ? known : known.filter((line) => line.mode === activeMode);
  const pick = (next: TransitMode | 'all') => {
    setMode(next);
    setAll(false);
  };
  const shown = all ? lines : lines.slice(0, FIRST);
  return (
    <Card testID="transit-lines">
      <View style={{ gap: spacing.md }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Text variant="headline" accessibilityRole="header" style={styles.flex}>
            {t('transport.lines.title')}
          </Text>
          <InfoButton title={t('transport.lines.title')} lines={[t('transport.lines.info')]} />
        </View>
        {!entry ? (
          <>
            <Text variant="callout" tone="secondary">
              {t('transport.lines.hint')}
            </Text>
            <Button
              title={t('transport.lines.download')}
              icon="download-outline"
              variant="secondary"
              loading={busy}
              disabled={offline || !center}
              onPress={() => void download()}
              testID="transit-lines-download"
            />
          </>
        ) : known.length === 0 ? (
          <Text variant="callout" tone="secondary" testID="transit-lines-none">
            {t('transport.lines.none', { at })}
          </Text>
        ) : (
          <>
            {modes.length > 1 ? (
              <CategoryTiles
                options={[
                  { value: 'all', label: t('transport.filterAll'), icon: 'apps-outline', testID: 'transit-lines-mode-all' },
                  ...modes.map((candidate) => ({
                    value: candidate,
                    label: t(`transport.lines.mode.${candidate}`),
                    icon: MODE_ICONS[candidate],
                    tone: MODE_TONES[candidate],
                    testID: `transit-lines-mode-${candidate}`,
                  })),
                ]}
                value={activeMode}
                onChange={pick}
                accessibilityLabel={t('transport.filters')}
                testID="transit-lines-modes"
              />
            ) : null}
            <View>
              {shown.map((line, index) => (
                <View key={`${line.mode}-${line.network}-${line.ref || line.name}`}>
                  {index > 0 ? <Divider /> : null}
                  <LineRow line={line} showMode={activeMode === 'all'} />
                </View>
              ))}
            </View>
            {lines.length > FIRST && !all ? (
              <Button title={tn('transport.lines.showAll', lines.length)} variant="ghost" onPress={() => setAll(true)} testID="transit-lines-all" />
            ) : null}
          </>
        )}
        {entry?.busMissing ? (
          <Text variant="footnote" tone="secondary" testID="transit-lines-bus-missing">
            {t('transport.lines.busMissing')}
          </Text>
        ) : null}
        {entry ? (
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Icon name="checkmark-circle-outline" size={16} tone="success" />
            <Text variant="footnote" tone="tertiary" style={styles.flex}>
              {t('transport.lines.kept', { date: formatDayLong(entry.fetchedAt.slice(0, 10)) })}
            </Text>
            {!offline ? (
              <Button title={t('transport.lines.refresh')} variant="ghost" size="sm" loading={busy} onPress={() => void download()} testID="transit-lines-refresh" />
            ) : null}
          </View>
        ) : offline ? (
          <Text variant="footnote" tone="tertiary" style={{ color: colors.textTertiary }}>
            {t('transport.lines.offline')}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

/** Une ligne : numéro cerclé de sa couleur, puis ses terminus. */
function LineRow({ line, showMode }: { line: TransitLine; showMode: boolean }) {
  const { colors, spacing, radius } = useTheme();
  const route = transitLineRoute(line);
  const mode = t(`transport.lines.mode.${line.mode}`);
  const [open, setOpen] = useState(false);
  const tint = line.colour ?? colors.border;
  return (
    <View>
    <PressableScale
      onPress={() => setOpen(!open)}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`${mode} ${line.ref}. ${route}. ${t('transport.lines.stopsA11y')}`}
      testID={`transit-line-${line.mode}-${line.ref || line.name}`}>
    <View style={[styles.line, { gap: spacing.md, paddingVertical: spacing.sm }]}>
      {/* La couleur vient d'OpenStreetMap (couleur officielle de la ligne) : c'est une donnée, pas un style. */}
      <View style={[styles.badge, { borderRadius: radius.sm, paddingHorizontal: spacing.xs, borderColor: line.colour ?? colors.border }]}>
        {line.ref ? (
          <Text variant="footnote" weight="semibold" numberOfLines={1}>
            {line.ref}
          </Text>
        ) : (
          <Icon name={MODE_ICONS[line.mode]} size={16} tone="secondary" />
        )}
      </View>
      <View style={styles.flex}>
        <Text variant="callout" numberOfLines={2}>
          {route || mode}
        </Text>
        <Text variant="footnote" tone="secondary">
          {[route && showMode ? mode : '', line.stops.length > 0 ? tn('transport.lines.stops', line.stops.length) : ''].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} tone="tertiary" />
    </View>
    </PressableScale>
    {open ? (
      line.stops.length === 0 ? (
        <Text variant="footnote" tone="tertiary" style={{ paddingBottom: spacing.sm }}>
          {t('transport.lines.noStops')}
        </Text>
      ) : (
        // Le plan de la ligne : ses arrêts dans l'ordre, reliés par un trait à sa couleur.
        <View style={{ paddingLeft: spacing.lg, paddingBottom: spacing.md }} testID="transit-line-stops">
          {line.stops.map((stop, index) => (
            <View key={`${index}-${stop}`} style={[styles.stop, { gap: spacing.md }]}>
              <View style={styles.rail}>
                <View style={[styles.track, { backgroundColor: tint, opacity: index === 0 ? 0 : 1 }]} />
                <View style={[styles.dot, { borderColor: tint, backgroundColor: colors.surface }]} />
                <View style={[styles.track, { backgroundColor: tint, opacity: index === line.stops.length - 1 ? 0 : 1 }]} />
              </View>
              <Text variant={index === 0 || index === line.stops.length - 1 ? 'subhead' : 'footnote'} weight={index === 0 || index === line.stops.length - 1 ? 'semibold' : 'regular'} style={styles.flex}>
                {stop}
              </Text>
            </View>
          ))}
        </View>
      )
    ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  stop: { flexDirection: 'row', alignItems: 'center', minHeight: 30 },
  rail: { width: 14, alignSelf: 'stretch', alignItems: 'center' },
  track: { flex: 1, width: 3 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 3 },
  badge: { minWidth: 48, minHeight: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
