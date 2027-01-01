import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { catalogPlacesOf } from '@/data/catalog';
import { ALL_COUNTRIES, DESTINATIONS, placeInCountry, writtenPlace } from '@/data/destinations';
import type { LiveNetwork } from '@/data/transport/liveNetworks';
import { cityNetworkAt, cityNetworkOf, isLive, type PlanNetwork } from '@/data/transport/planNetworks';
import { findDestination } from '@/domain/destinations';
import { PLACE_FAMILIES, type PlaceFamily } from '@/domain/globe';
import { skiAltitudeLabel } from '@/features/discover/skiDisplay';
import { kindLabel } from '@/features/discover/discoverDisplay';
import { EscaleStars } from '@/features/discover/EscaleStars';
import { PlaceThumb } from '@/features/discover/PlaceThumb';
import { t, tn } from '@/i18n';
import { Button, Chip, Icon, IconButton, RemoteImage, Text, useTheme } from '@/ui';

import { cityOfPlace, familyCounts, FILTER_ICONS, type GlobeFilter, type GlobeMarker } from './globeData';

interface GlobeCardProps {
  marker: GlobeMarker | null;
  /** Texte de la fiche quand rien n'est choisi. */
  summary: string;
  /** Le « i » de la fiche vide : comment ça marche, d'où viennent les cartes. */
  info?: ReactNode;
  filter: GlobeFilter;
  liked: boolean;
  onClose: () => void;
  onSeePlaces: (marker: GlobeMarker) => void;
  onCreateTrip: (destination: string) => void;
  /** « Créer un voyage », ou « Partir ici » quand on choisit la destination d'un voyage en cours de création. */
  createLabel: string;
  /** On choisit une destination : ce bouton devient le principal. */
  picking: boolean;
  onToggleLike: (marker: GlobeMarker) => void;
  onPickFamily: (family: PlaceFamily) => void;
  /** Ses bus et ses trams, là où ils roulent, ou le plan de ses lignes. */
  onLive: (networkId: string) => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

/** Une ville de nos guides, écrite pour qu'un voyage y mène bien : « Valence, Espagne ». */
function cityText(name: string): string {
  const place = findDestination(name, DESTINATIONS);
  return place ? writtenPlace(place) : name;
}

/** Fiche du bas : la ville, l'idée ou le lieu choisi sur le globe (ou une simple invitation à toucher). */
export function GlobeCard({ marker, summary, info, filter, liked, onClose, onSeePlaces, onCreateTrip, createLabel, picking, onToggleLike, onPickFamily, onLive, onLayout }: GlobeCardProps) {
  const { colors, spacing, radius } = useTheme();
  const frame = [
    styles.card,
    { backgroundColor: colors.surface, borderRadius: radius.lg, borderColor: colors.border, padding: spacing.md, gap: spacing.sm, shadowColor: colors.text },
  ];

  if (!marker) {
    return (
      <View style={frame} onLayout={onLayout} testID="globe-card-empty">
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name="hand-left-outline" size={18} color={colors.primary} />
          <Text variant="subhead" style={styles.flex}>
            {t('globe.hint')}
          </Text>
          <Text variant="footnote" tone="secondary" testID="globe-summary">
            {summary}
          </Text>
          {info}
        </View>
      </View>
    );
  }

  /** Le grand voyage vers cet endroit : l'espace, les nuages, puis son nom en grand. */
  const fly = <IconButton icon="airplane" tone="primary" filled onPress={() => onSeePlaces(marker)} accessibilityLabel={t('globe.flyTo', { name: marker.label })} testID="globe-fly" />;
  const close = <IconButton icon="close" size="sm" onPress={onClose} accessibilityLabel={t('globe.close')} testID="globe-card-close" />;
  const seeLines = (network: LiveNetwork | PlanNetwork | null) =>
    network ? (
      <Button
        title={t(isLive(network) ? 'live.entryShort' : 'linePlan.entryShort')}
        icon={isLive(network) ? 'bus' : 'git-branch'}
        size="sm"
        variant="tonal"
        onPress={() => onLive(network.id)}
        accessibilityLabel={t(isLive(network) ? 'live.entryA11y' : 'linePlan.entryA11y', { city: network.city })}
        testID="globe-live"
      />
    ) : null;

  if (marker.kind === 'city' && marker.city) {
    const city = marker.city;
    const counts = familyCounts(city.key);
    return (
      <View style={frame} onLayout={onLayout} testID="globe-card-city">
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Text variant="title2" numberOfLines={1}>
              {city.name}
            </Text>
            <Text variant="footnote" tone="secondary">
              {tn('globe.cityPlaces', catalogPlacesOf(city.key).length)}
            </Text>
          </View>
          {seeLines(cityNetworkOf(cityText(city.name)))}
          {close}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
          {PLACE_FAMILIES.filter((family) => counts[family] > 0).map((family) => (
            <Chip
              key={family}
              label={`${t(`globe.filters.${family}`)} ${counts[family]}`}
              icon={FILTER_ICONS[family]}
              selected={filter === family}
              onPress={() => onPickFamily(family)}
              accessibilityLabel={t('globe.familyCount', { name: t(`globe.filters.${family}`), count: counts[family] })}
              testID={`globe-family-${family}`}
            />
          ))}
        </ScrollView>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Button title={t('globe.seePlaces')} size="sm" variant={picking ? 'secondary' : 'primary'} onPress={() => onSeePlaces(marker)} style={styles.flex} testID="globe-see-places" />
          <Button
            title={createLabel}
            size="sm"
            variant={picking ? 'primary' : 'secondary'}
            onPress={() => onCreateTrip(cityText(city.name))}
            style={styles.flex}
            testID="globe-create-trip"
          />
        </View>
      </View>
    );
  }

  if (marker.kind === 'idea' && marker.idea) {
    const idea = marker.idea;
    return (
      <View style={frame} onLayout={onLayout} testID="globe-card-idea">
        <View style={[styles.row, { gap: spacing.md }]}>
          <View style={[styles.thumb, { borderRadius: radius.md, backgroundColor: colors.primarySoft }]}>
            {/* L'icône reste dessous : elle se voit si la photo n'arrive pas. */}
            <Icon name="heart" size={24} color={colors.primary} />
            {idea.photo ? (
              <RemoteImage source={{ uri: idea.photo.url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
            ) : null}
          </View>
          <View style={styles.flex}>
            <Text variant="caption" tone="secondary">
              {t('globe.idea')} · {idea.country}
            </Text>
            <Text variant="headline" numberOfLines={2}>
              {idea.name}
            </Text>
            <Text variant="footnote" tone="secondary" numberOfLines={2}>
              {idea.pitch}
            </Text>
          </View>
          {fly}
          {close}
        </View>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Button
            title={liked ? t('globe.liked') : t('globe.like')}
            size="sm"
            icon={liked ? 'heart' : 'heart-outline'}
            variant={liked ? 'tonal' : 'secondary'}
            onPress={() => onToggleLike(marker)}
            style={styles.flex}
            testID="globe-like"
          />
          <Button title={createLabel} size="sm" onPress={() => onCreateTrip(placeInCountry(idea.name, idea.country))} style={styles.flex} testID="globe-create-trip" />
        </View>
      </View>
    );
  }

  if (marker.kind === 'place' && marker.place) {
    const place = marker.place;
    const city = cityOfPlace(place);
    return (
      <View style={frame} onLayout={onLayout} testID="globe-card-place">
        <View style={[styles.row, { gap: spacing.md }]}>
          <PlaceThumb place={place} size={64} />
          <View style={styles.flex}>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {kindLabel(place.kind, place.topKind, place.name)}
              {city ? ` · ${city.name}` : ''}
            </Text>
            <Text variant="headline" numberOfLines={2}>
              {place.name}
            </Text>
            <EscaleStars place={place} />
          </View>
          {close}
        </View>
        {place.description ? (
          <Text variant="footnote" tone="secondary" numberOfLines={3}>
            {place.description}
          </Text>
        ) : null}
        {city ? (
          <Button title={createLabel} size="sm" variant={picking ? 'primary' : 'secondary'} onPress={() => onCreateTrip(cityText(city.name))} testID="globe-create-trip" />
        ) : null}
      </View>
    );
  }

  if (marker.kind === 'resort' && marker.resort) {
    const resort = marker.resort;
    const facts = [ALL_COUNTRIES[resort.country]?.name, skiAltitudeLabel(resort)].filter(Boolean).join(' · ');
    return (
      <View style={frame} onLayout={onLayout} testID="globe-card-resort">
        <View style={[styles.row, { gap: spacing.md }]}>
          <View style={[styles.thumb, { borderRadius: radius.md, backgroundColor: colors.primarySoft }]}>
            <Icon name="snow" size={28} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text variant="caption" tone="secondary">
              {t('globe.resort')}
            </Text>
            <Text variant="headline" numberOfLines={2}>
              {resort.name}
            </Text>
            {facts ? (
              <Text variant="footnote" tone="secondary" numberOfLines={1}>
                {facts}
              </Text>
            ) : null}
          </View>
          {fly}
          {close}
        </View>
        <Button title={createLabel} size="sm" onPress={() => onCreateTrip(resort.name)} testID="globe-create-trip" />
      </View>
    );
  }

  if (marker.kind === 'spot') {
    return (
      <View style={frame} onLayout={onLayout} testID="globe-card-spot">
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Text variant="title2" numberOfLines={1}>
              {marker.label}
            </Text>
            {marker.detail ? (
              <Text variant="footnote" tone="secondary" numberOfLines={1}>
                {marker.detail}
              </Text>
            ) : null}
          </View>
          {seeLines(cityNetworkAt({ latitude: marker.lat, longitude: marker.lon }))}
          {fly}
          {close}
        </View>
        <Button title={createLabel} size="sm" onPress={() => onCreateTrip(placeInCountry(marker.label, marker.detail?.split(', ').at(-1) ?? ''))} testID="globe-create-trip" />
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  thumb: { width: 64, height: 64, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
