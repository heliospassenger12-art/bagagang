import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatDayShort } from '@/domain/dates';
import type { GeoPoint } from '@/domain/itinerary';
import { osmCacheKey } from '@/domain/places';
import { t, tn } from '@/i18n';
import { searchOsmPlaces, useOsmCache, type OsmSearchStatus } from '@/services/discoverOsm';
import { Button, Card, Icon, Text, useTheme } from '@/ui';

export interface OsmCardProps {
  center: GeoPoint;
  radiusKm: number;
  /** Station de ski ou voyage « Ski » : la recherche demande aussi loueurs, écoles de ski et pistes de luge. */
  snow?: boolean;
}

/**
 * « Plus d'idées avec OpenStreetMap » : recherche en ligne (gratuite, sans compte) autour du point
 * choisi. Les résultats restent sur le téléphone (l'écran les relit dans le cache) ; sans réseau,
 * on le dit simplement.
 */
export function OsmCard({ center, radiusKm, snow = false }: OsmCardProps) {
  const { colors, radius, spacing } = useTheme();
  const [busy, setBusy] = useState(false);
  const key = osmCacheKey(center, radiusKm);
  // Recherche déjà faite pour ce point et ce rayon : relue sur le téléphone, sans réseau.
  const entry = useOsmCache((state) => state.entries[key]);
  const [last, setLast] = useState<{ key: string; status: OsmSearchStatus } | null>(null);
  const status: OsmSearchStatus | null = last?.key === key ? last.status : entry ? 'cached' : null;
  const count = entry?.places.length ?? 0;
  const fetchedAt = entry?.fetchedAt ?? null;

  const search = async () => {
    setBusy(true);
    const result = await searchOsmPlaces(center, radiusKm, { force: !!entry, snow });
    setBusy(false);
    setLast({ key, status: result.status });
  };

  const message =
    status === 'ok'
      ? tn('discover.osm.found', count)
      : status === 'cached' && fetchedAt
        ? `${tn('discover.osm.found', count)}. ${t('discover.osm.cached', { date: formatDayShort(fetchedAt.slice(0, 10)) })}`
        : status === 'offline'
          ? t('discover.osm.offline')
          : status === 'error'
            ? t('discover.osm.error')
            : null;

  return (
    <Card elevated={false} testID="discover-osm">
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}>
          <Icon name="globe-outline" size={22} tone="secondary" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="headline">{t('discover.osm.title')}</Text>
          <Text variant="footnote" tone="secondary">
            {t('discover.osm.hint')}
          </Text>
        </View>
      </View>
      {message ? (
        <Text
          variant="footnote"
          tone={status === 'offline' || status === 'error' ? 'warning' : 'success'}
          weight="medium"
          style={{ marginTop: spacing.md }}
          testID={`discover-osm-${status}`}>
          {message}
        </Text>
      ) : null}
      {status === 'ok' || status === 'cached' ? (
        <Text variant="caption" tone="tertiary" style={{ marginTop: spacing.xs }}>
          {`${t('discover.osm.noRating')} ${t('discover.osm.credit')}`}
        </Text>
      ) : null}
      <Button
        title={busy ? t('discover.osm.searching') : status === 'ok' || status === 'cached' ? t('discover.osm.refresh') : t('discover.osm.search')}
        icon="search-outline"
        variant="secondary"
        size="sm"
        loading={busy}
        disabled={busy}
        onPress={() => void search()}
        style={{ marginTop: spacing.md }}
        fullWidth
        testID="discover-osm-search"
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
