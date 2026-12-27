import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { rankPlaces, type RankedPlace } from '@/domain/places';
import { kindFits, tripStyle } from '@/domain/themeGroups';
import { t } from '@/i18n';
import { knownPlacePhoto } from '@/services/placePhotos';
import { Button, PressableScale, RemoteImage, Text, elevation, useTheme } from '@/ui';

import { discoverPath, kindLabel, placePath } from './discoverDisplay';
import { useDiscoverData } from './useDiscoverData';

/** Nombre de lieux montrés sur la page du voyage. */
const MUST_SEE_COUNT = 5;

/**
 * « À ne pas manquer » sur la page du voyage : quelques lieux en photos, à faire défiler. Ce sont les
 * mieux classés pour le groupe (même classement qu'« Activités », jamais de partenaire mis en avant),
 * parmi ceux qui ont une photo. Rien ne s'affiche pour une ville sans lieux connus.
 */
export function MustSeeStrip({ ctx }: { ctx: TripContext }) {
  const { tripId } = ctx;
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const data = useDiscoverData(ctx);
  const style = tripStyle(ctx.trip);
  const picks = useMemo(
    () =>
      rankPlaces(data.places.filter((place) => kindFits(place.kind, style)), { profiles: data.profiles })
        .filter((entry) => !!knownPlacePhoto(entry.place))
        .slice(0, MUST_SEE_COUNT),
    [data.places, data.profiles, style],
  );
  if (picks.length === 0) return null;
  return (
    <View style={{ gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.md }} testID="trip-must-see">
      <View style={[styles.between, { paddingHorizontal: spacing.lg }]}>
        <Text variant="title2" accessibilityRole="header">
          {t('discover.mustSee.title')}
        </Text>
        <Button title={t('discover.mustSee.all')} variant="ghost" size="sm" iconRight="chevron-forward" onPress={() => router.push(discoverPath(tripId))} testID="must-see-all" />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t('discover.mustSee.title')}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.sm }}>
        {picks.map((entry) => (
          <PressableScale
            key={entry.place.id}
            onPress={() => router.push(placePath(tripId, entry.place.id))}
            accessibilityRole="button"
            accessibilityLabel={`${entry.place.name}. ${kindLabel(entry.place.kind, entry.place.topKind, entry.place.name)}`}
            style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.lg }, elevation(theme, 'md')]}
            testID={`must-see-${entry.place.id}`}>
            <MustSeePhoto entry={entry} />
            <View style={{ padding: spacing.sm, gap: 2 }}>
              <Text variant="callout" weight="semibold" numberOfLines={2}>
                {entry.place.name}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {kindLabel(entry.place.kind, entry.place.topKind, entry.place.name)}
              </Text>
            </View>
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  );
}

function MustSeePhoto({ entry }: { entry: RankedPlace }) {
  const { colors, radius, spacing } = useTheme();
  const photo = knownPlacePhoto(entry.place);
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.photo, { backgroundColor: colors.primarySoft, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }]}>
      {photo && !failed ? (
        <RemoteImage source={{ uri: photo.url }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      ) : null}
      {photo?.illustration && !failed ? (
        <View style={[styles.badge, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}>
          <Text variant="caption" weight="semibold" style={{ color: colors.onInverseSurface }}>
            {t('discover.place.illustration')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { width: 260 },
  photo: { width: '100%', height: 190, overflow: 'hidden' },
  badge: { position: 'absolute', top: 6, left: 6, paddingVertical: 2, opacity: 0.9 },
});
