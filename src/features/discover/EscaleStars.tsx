import { StyleSheet, View } from 'react-native';

import type { Place } from '@/domain/places';
import { t } from '@/i18n';
import { Icon, Text, useTheme } from '@/ui';

export interface EscaleStarsProps {
  place: Pick<Place, 'escaleStars' | 'source' | 'wikidata'>;
  /** Affiche aussi le libellé « Coup de cœur Escale ». */
  long?: boolean;
  /** Posé sur une photo : la couleur des textes sur photo, lisible dans les deux thèmes. */
  onMedia?: boolean;
}

/**
 * Note « Coup de cœur Escale » (1 à 5 étoiles, sélection de la rédaction). Un lieu d'OpenStreetMap
 * n'a pas de note : on l'écrit clairement plutôt que d'afficher des étoiles vides.
 */
export function EscaleStars({ place, long = false, onMedia = false }: EscaleStarsProps) {
  const { colors, spacing } = useTheme();
  if (!place.escaleStars) {
    return (
      <Text variant="caption" tone="tertiary" style={onMedia ? { color: colors.onMedia } : undefined} testID="place-no-rating">
        {t(place.source === 'catalog' && place.wikidata ? 'discover.stars.wikidata' : 'discover.stars.osm')}
      </Text>
    );
  }
  const count = place.escaleStars;
  return (
    <View
      style={[styles.row, { gap: spacing.xs }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={t(place.wikidata ? 'discover.stars.fameA11y' : 'discover.stars.a11y', { count })}>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((index) => (
          <Icon key={index} name={index <= count ? 'star' : 'star-outline'} size={13} tone="warning" color={onMedia ? colors.onMedia : undefined} />
        ))}
      </View>
      {long ? (
        <Text variant="caption" tone="secondary" weight="medium">
          {t(place.wikidata ? 'discover.stars.fame' : 'discover.stars.label')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
