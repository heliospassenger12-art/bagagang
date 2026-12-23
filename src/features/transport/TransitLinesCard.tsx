import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import { formatDayLong } from '@/domain/dates';
import { TRANSIT_MODES, transitLineRoute, type TransitLine, type TransitMode } from '@/domain/transitLines';
import { t, tn } from '@/i18n';
import { useIsOffline } from '@/services/network';
import { downloadTransitLines, storedTransitLines, useTransitLines } from '@/services/transitLines';
import { Button, Card, Chip, Divider, Icon, InfoButton, Text, useTheme, useToast, type IconName } from '@/ui';

const MODE_ICONS: Record<TransitMode, IconName> = { subway: 'subway-outline', light_rail: 'train-outline', tram: 'train-outline' };
/** Lignes montrées avant « Tout voir ». */
const FIRST = 12;

/**
 * « Lignes de métro et de tram » : téléchargées depuis OpenStreetMap à la demande, puis gardées sur
 * le téléphone (elles se relisent sans réseau). Numéro, terminus et couleur seulement : ni horaires
 * ni prix. Seul le centre de la ville part.
 */
export function TransitLinesCard({ center, city }: { center: GeoPoint; city: string }) {
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const offline = useIsOffline();
  const entry = useTransitLines((state) => storedTransitLines(state, center));
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const [mode, setMode] = useState<TransitMode | 'all'>('all');

  const download = async () => {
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
              {t('transport.lines.hint', { city })}
            </Text>
            <Button
              title={t('transport.lines.download')}
              icon="download-outline"
              variant="secondary"
              loading={busy}
              disabled={offline}
              onPress={() => void download()}
              testID="transit-lines-download"
            />
          </>
        ) : known.length === 0 ? (
          <Text variant="callout" tone="secondary" testID="transit-lines-none">
            {t('transport.lines.none', { city })}
          </Text>
        ) : (
          <>
            {modes.length > 1 ? (
              <View style={[styles.wrap, { gap: spacing.sm }]} accessibilityLabel={t('transport.filters')}>
                <Chip label={t('transport.filterAll')} selected={activeMode === 'all'} onPress={() => pick('all')} testID="transit-lines-mode-all" />
                {modes.map((candidate) => (
                  <Chip
                    key={candidate}
                    label={t(`transport.lines.mode.${candidate}`)}
                    icon={MODE_ICONS[candidate]}
                    selected={activeMode === candidate}
                    onPress={() => pick(candidate)}
                    testID={`transit-lines-mode-${candidate}`}
                  />
                ))}
              </View>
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
  return (
    <View style={[styles.line, { gap: spacing.md, paddingVertical: spacing.sm }]} accessible accessibilityLabel={`${mode} ${line.ref}. ${route}`}>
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
        {route && showMode ? (
          <Text variant="footnote" tone="secondary">
            {mode}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  badge: { minWidth: 48, minHeight: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
