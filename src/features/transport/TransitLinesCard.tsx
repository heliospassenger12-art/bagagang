import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import { formatDayLong } from '@/domain/dates';
import { transitLineRoute, type TransitLine, type TransitMode } from '@/domain/transitLines';
import { t, tn } from '@/i18n';
import { useIsOffline } from '@/services/network';
import { downloadTransitLines, storedTransitLines, useTransitLines } from '@/services/transitLines';
import { Button, Card, Icon, InfoButton, Text, useTheme, useToast, type IconName } from '@/ui';

const MODE_ICONS: Record<TransitMode, IconName> = { subway: 'subway-outline', light_rail: 'train-outline', tram: 'train-outline' };
/** Lignes montrées avant « Tout voir ». */
const FIRST = 6;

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

  const download = async () => {
    setBusy(true);
    const status = await downloadTransitLines(center);
    setBusy(false);
    if (status !== 'ok') toast.show(t(status === 'offline' ? 'transport.lines.offline' : 'transport.lines.busy'));
  };

  const lines = entry?.lines ?? [];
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
        ) : lines.length === 0 ? (
          <Text variant="callout" tone="secondary" testID="transit-lines-none">
            {t('transport.lines.none', { city })}
          </Text>
        ) : (
          <>
            {shown.map((line) => (
              <LineRow key={`${line.mode}-${line.network}-${line.ref || line.name}`} line={line} />
            ))}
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

function LineRow({ line }: { line: TransitLine }) {
  const { colors, spacing } = useTheme();
  const route = transitLineRoute(line);
  const mode = t(`transport.lines.mode.${line.mode}`);
  return (
    <View style={[styles.row, { gap: spacing.sm }]} accessible accessibilityLabel={`${mode} ${line.ref}. ${route}`}>
      {/* La couleur vient d'OpenStreetMap (couleur officielle de la ligne) : c'est une donnée, pas un style. */}
      <View style={[styles.dot, { backgroundColor: line.colour ?? colors.surface, borderColor: colors.border }]} />
      <Icon name={MODE_ICONS[line.mode]} size={18} tone="secondary" />
      <View style={styles.flex}>
        <Text variant="callout">{line.ref ? `${mode} ${line.ref}` : mode}</Text>
        {route ? (
          <Text variant="footnote" tone="secondary">
            {route}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: StyleSheet.hairlineWidth },
});
