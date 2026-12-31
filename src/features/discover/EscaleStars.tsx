import { StyleSheet, View } from 'react-native';

import type { Place } from '@/domain/places';
import { t } from '@/i18n';
import { Icon, Text, useTheme } from '@/ui';

export interface EscaleStarsProps {
  place: Pick<Place, 'escaleStars' | 'source' | 'wikidata' | 'fame'>;
  /** Affiche aussi le libellé « Coup de cœur BagaGang ». */
  long?: boolean;
  /** Posé sur une photo : la couleur des textes sur photo, lisible dans les deux thèmes. */
  onMedia?: boolean;
}

/** Renommée relevée sur Wikidata : deux mots, JAMAIS des étoiles (tout le monde les lit « bien noté ») ; peu connu : rien. */
export const fameOf = ({ wikidata, escaleStars, fame = 0 }: EscaleStarsProps['place']): 'very' | 'known' | null => {
  if (!wikidata || !escaleStars) return null;
  // Le nombre d'articles dit plus que les étoiles : la cathédrale de Strasbourg (48) est « Très connue ».
  if (escaleStars > 3 || fame >= 45) return 'very';
  return escaleStars === 3 || fame >= 20 ? 'known' : null;
};

/**
 * Ce qu'on peut dire d'un lieu : « Coup de cœur BagaGang » (1 à 5 étoiles, sélection de la rédaction), ou « Très connu » (renommée). Un lieu
 * d'OpenStreetMap n'a pas de note : on l'écrit clairement plutôt que d'afficher des étoiles vides.
 */
export function EscaleStars({ place, long = false, onMedia = false }: EscaleStarsProps) {
  const { colors, radius, spacing } = useTheme();
  if (!place.escaleStars) {
    return (
      <Text variant="caption" tone="tertiary" style={onMedia ? { color: colors.onMedia } : undefined} testID="place-no-rating">
        {t(place.source === 'catalog' && place.wikidata ? 'discover.stars.wikidata' : 'discover.stars.osm')}
      </Text>
    );
  }
  if (place.wikidata) {
    const fame = fameOf(place);
    return fame ? (
      <View style={[styles.pill, { backgroundColor: onMedia ? colors.inverseSurface : colors.surfaceAlt, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]} testID={`place-fame-${fame}`}>
        <Text variant="caption" weight="semibold" tone="secondary" style={onMedia ? { color: colors.onInverseSurface } : undefined} numberOfLines={1}>
          {t(`discover.fame.${fame}`)}
        </Text>
      </View>
    ) : null;
  }
  const count = place.escaleStars;
  return (
    <View style={[styles.row, { gap: spacing.xs }]} accessible accessibilityRole="image" accessibilityLabel={t('discover.stars.a11y', { count })}>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((index) => (
          <Icon key={index} name={index <= count ? 'star' : 'star-outline'} size={13} tone="warning" color={onMedia ? colors.onMedia : undefined} />
        ))}
      </View>
      {long ? (
        <Text variant="caption" tone="secondary" weight="medium">
          {t('discover.stars.label')}
        </Text>
      ) : null}
    </View>
  );
}

/** Ce que veulent dire les mots et les étoiles de cette liste ; `null` si elle n'en montre pas. */
export function starsLegend(places: readonly EscaleStarsProps['place'][]): string | null {
  const lines = [
    places.some((place) => place.escaleStars && !place.wikidata) ? t('discover.stars.explain') : null,
    places.some((place) => fameOf(place) !== null) ? t('discover.fame.explain') : null,
  ].filter(Boolean);
  return lines.length > 0 ? lines.join(' ') : null;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  pill: { alignSelf: 'flex-start', paddingVertical: 1 },
});
