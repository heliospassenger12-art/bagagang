import { StyleSheet, View } from 'react-native';

import { formatDistance } from '@/domain/itinerary';
import type { RankedPlace } from '@/domain/places';
import { t } from '@/i18n';
import { Button, Icon, PressableScale, Text, useTheme } from '@/ui';

import { KIND_ICONS, kindLabel, priceLabel } from './discoverDisplay';
import { EscaleStars } from './EscaleStars';

export interface MealRowProps {
  ranked: RankedPlace;
  onOpen: () => void;
  /** Bouton « Ajouter à 12:15 » (absent : simple ligne qui ouvre la fiche). */
  actionLabel?: string;
  actionA11y?: string;
  onAction?: () => void;
  /** L'adresse est déjà au programme à cette heure. */
  done?: boolean;
  testID?: string;
}

/** Une adresse proposée pour manger : type, distance à pied, note Escale, ajout en un toucher. */
export function MealRow({ ranked, onOpen, actionLabel, actionA11y, onAction, done = false, testID }: MealRowProps) {
  const { colors, radius, spacing } = useTheme();
  const { place, distanceMeters } = ranked;
  const facts = [
    kindLabel(place.kind),
    distanceMeters !== null ? t('discover.meal.walk', { distance: formatDistance(distanceMeters) }) : null,
    place.price !== null ? priceLabel(place.price) : null,
  ].filter((part): part is string => !!part);

  return (
    <View style={[styles.row, { gap: spacing.md, paddingVertical: spacing.sm }]} testID={testID}>
      <PressableScale
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t('discover.screen.openPlace', { name: place.name })}
        style={[styles.row, styles.flex, { gap: spacing.md, minHeight: 44 }]}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
          <Icon name={KIND_ICONS[place.kind]} size={20} tone="accent" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="subhead" weight="semibold" numberOfLines={1}>
            {place.name}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={2}>
            {facts.join(' · ')}
          </Text>
          <EscaleStars place={place} />
        </View>
      </PressableScale>
      {onAction && actionLabel ? (
        done ? (
          <Icon name="checkmark-circle" size={26} tone="success" accessibilityLabel={t('discover.place.inProgram')} />
        ) : (
          <Button title={actionLabel} size="sm" variant="tonal" onPress={onAction} accessibilityLabel={actionA11y} testID={testID ? `${testID}-add` : undefined} />
        )
      ) : (
        <Icon name="chevron-forward" size={18} tone="tertiary" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
