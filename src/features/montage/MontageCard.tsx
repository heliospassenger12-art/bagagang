import { StyleSheet, View } from 'react-native';

import { clockDuration } from '@/domain/montage';
import type { Montage, Trip, User } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Text, useTheme, VisibilityBadge } from '@/ui';

import { MontageStatusChip } from './MontageStatusChip';
import { ownerLine, selectionSummary, statusLabel } from './montageText';
import { MontageThumbnail } from './MontageThumbnail';
import { useMontageMedia, useTripMediaRows } from './useMontageData';

export interface MontageCardProps {
  montage: Montage;
  /** Voyage du montage (sert aux règles de visibilité des médias). */
  trip: Trip;
  /** Identité affichée (« Je suis… »). */
  me: User;
  /** Nom de l'auteur quand ce n'est pas l'identité affichée (« Montage de Léa »). */
  ownerName?: string;
  /** Ligne en plus sous le titre (ex. le nom du voyage, dans l'espace « Souvenirs »). */
  caption?: string;
  onPress: () => void;
}

/**
 * Carte d'un montage (liste du voyage, espace « Souvenirs ») : vignette, titre, état, badge
 * privé / partagé et résumé de la sélection. La carte calcule elle-même ce que l'identité affichée
 * a le droit de voir : la vignette n'est jamais un média d'un album qui ne lui est pas partagé.
 */
export function MontageCard({ montage, trip, me, ownerName, caption, onPress }: MontageCardProps) {
  const { spacing } = useTheme();
  const rows = useTripMediaRows(trip.id);
  const selection = useMontageMedia(montage, trip, me, rows);
  const duration = clockDuration(montage.resultDurationMs);
  // Vidéo terminée : sa durée réelle ; sinon le résumé de la sélection visible.
  const summary = montage.resultFile && duration ? duration : selectionSummary(selection.items, montage);

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={t('montage.list.cardLabel', {
        title: montage.title,
        status: statusLabel(montage.status),
        count: summary,
      })}
      testID={`montage-card-${montage.id}`}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <MontageThumbnail montage={montage} cover={selection.items[0]} width={76} height={76} />
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="headline" numberOfLines={2} testID="montage-card-title">
            {montage.title}
          </Text>
          <Text variant="subhead" tone="secondary" numberOfLines={1}>
            {summary}
          </Text>
          {caption ? (
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {caption}
            </Text>
          ) : null}
          {ownerName ? (
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {ownerLine(ownerName)}
            </Text>
          ) : null}
          <View style={[styles.meta, { gap: spacing.sm, marginTop: spacing.sm }]}>
            <VisibilityBadge
              visibility={montage.visibility}
              sharedWithCount={montage.sharedWith.length}
              testID={`montage-badge-${montage.visibility}`}
            />
            <MontageStatusChip status={montage.status} />
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
});
