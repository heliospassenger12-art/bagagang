import { router } from 'expo-router';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { clockDuration } from '@/domain/montage';
import type { Montage, Trip } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Icon, Text, useTheme, VisibilityBadge } from '@/ui';

import { montagePath } from './montagePaths';
import { MontageThumbnail } from './MontageThumbnail';

export interface MontageMemoryCardProps {
  /** Montage terminé (vidéo rapportée) que l'identité affichée a le droit de voir. */
  montage: Montage;
  /** Voyage du montage : son nom est rappelé sous le titre. */
  trip: Pick<Trip, 'id' | 'name'>;
  /** Par défaut : ouvre la fiche du montage, où la vidéo se regarde. */
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Hauteur de l'image de la vidéo en haut de la carte. */
const COVER_HEIGHT = 150;

/**
 * Carte d'un montage terminé pour l'espace « Souvenirs » : l'image de la vidéo, le titre, le voyage,
 * la durée et le badge privé / partagé. Elle n'affiche QUE la vidéo terminée (jamais un média des
 * albums) : aucune règle de visibilité des albums n'entre donc en jeu ici. Elle prend toute la
 * largeur qu'on lui donne (une colonne ou une grille).
 */
export function MontageMemoryCard({ montage, trip, onPress, style }: MontageMemoryCardProps) {
  const { spacing } = useTheme();
  const duration = clockDuration(montage.resultDurationMs);
  const open = onPress ?? (() => router.push(montagePath(trip.id, montage.id)));

  return (
    <Card
      onPress={open}
      padding="none"
      accessibilityLabel={
        duration ? t('montage.memories.cardLabel', { title: montage.title, duration }) : montage.title
      }
      style={[styles.card, style]}
      testID={`montage-memory-${montage.id}`}>
      <MontageThumbnail montage={montage} width="100%" height={COVER_HEIGHT} square />
      <View style={{ padding: spacing.md, gap: spacing.xs }}>
        <Text variant="headline" numberOfLines={2}>
          {montage.title}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={1}>
          {duration ? `${trip.name} · ${duration}` : trip.name}
        </Text>
        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <VisibilityBadge visibility={montage.visibility} sharedWithCount={montage.sharedWith.length} />
          <View style={[styles.row, { gap: spacing.xs }]}>
            <Icon name="play-circle-outline" size={16} tone="primary" />
            <Text variant="footnote" weight="semibold" tone="primary">
              {t('montage.memories.watch')}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
});
