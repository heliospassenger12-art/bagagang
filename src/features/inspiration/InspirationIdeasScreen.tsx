import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { INSPIRATION } from '@/data/inspirationThemes';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import {
  MAX_IDEAS_PER_TRIP,
  likedInspirations,
  pickedIdeas,
  toggleTripIdea,
  tripDestinationFor,
  type InspirationDestination,
} from '@/domain/inspiration';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { setInspirationLiked } from '@/services/inspiration';
import { Button, EmptyState, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { IdeaCard } from './IdeaCard';
import { PosterFan } from './PosterFan';

const NONE: readonly string[] = [];

/** Formulaire « Nouveau voyage » avec la destination déjà remplie par les idées cochées. */
export function newTripPathFor(destinations: readonly InspirationDestination[]): string {
  return `/trip/new?destination=${encodeURIComponent(tripDestinationFor(destinations))}`;
}

/** « Mes idées de voyage » : on coche les destinations qui tentent, puis UN bouton « Créer un voyage ». */
export function InspirationIdeasScreen() {
  const me = useCurrentUser();
  // Changer d'identité : les cases cochées repartent de zéro.
  return <IdeasList key={me?.id ?? 'none'} meId={me?.id ?? null} />;
}

function IdeasList({ meId }: { meId: ID | null }) {
  const { spacing } = useTheme();
  const { width: window } = useWindowDimensions();
  const toast = useToast();
  const liked = useSession((state) => (meId ? state.inspirationLikedByUser?.[meId] : undefined)) ?? NONE;
  const ideas = likedInspirations(INSPIRATION, liked);
  // `null` = la personne n'a encore rien coché : avec une seule idée, elle l'est d'office.
  const [touched, setTouched] = useState<string[] | null>(null);
  const firstId = ideas.length === 1 ? ideas[0]?.id : undefined;
  const picked = pickedIdeas(ideas, touched ?? (firstId ? [firstId] : []));
  const pickedIds = picked.map((destination) => destination.id);

  const toggle = (destination: InspirationDestination) => {
    const next = toggleTripIdea(pickedIds, destination.id);
    if (next) setTouched(next);
    else toast.show(tn('inspiration.pickMax', MAX_IDEAS_PER_TRIP));
  };

  const remove = async (destination: InspirationDestination) => {
    if (!meId) return;
    try {
      await setInspirationLiked(meId, destination.id, false);
      toast.show(t('inspiration.removed'));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const hint = picked.length === 0 ? t('inspiration.pickHint') : tn('inspiration.pickedCount', picked.length);

  // Deux par ligne sur un téléphone, davantage si la place le permet.
  const inner = Math.min(window, 900) - spacing.lg * 2;
  const columns = Math.max(2, Math.floor((inner + spacing.md) / 230));
  const cell = (inner - spacing.md * (columns - 1)) / columns;

  return (
    <Screen
      scroll
      header={<ScreenHeader look="ideas" sticker="snapshots" title={t('inspiration.ideasTitle')} subtitle={ideas.length > 0 ? tn('inspiration.ideasCount', ideas.length) : undefined} back />}
      footer={
        ideas.length > 0 ? (
          <View style={{ gap: spacing.xs, paddingVertical: spacing.sm }}>
            <Text variant="footnote" tone="secondary" align="center" testID="inspiration-hint">
              {hint}
            </Text>
            <Button
              title={t('inspiration.createTrip')}
              variant="accent"
              size="lg"
              fullWidth
              icon="airplane"
              disabled={picked.length === 0}
              onPress={() => router.push(newTripPathFor(picked))}
              accessibilityLabel={t('inspiration.createTripA11y')}
              testID="inspiration-create"
            />
          </View>
        ) : undefined
      }
      testID="inspiration-ideas-screen">
      {ideas.length === 0 ? (
        <View style={styles.empty}>
          <PosterFan size={104} />
          <EmptyState
            title={t('inspiration.ideasEmptyTitle')}
            message={t('inspiration.ideasEmptyHint')}
            actionLabel={t('inspiration.explore')}
            onAction={() => router.replace('/inspiration')}
            testID="inspiration-ideas-empty"
          />
        </View>
      ) : (
        <View style={[styles.grid, { gap: spacing.md, paddingBottom: spacing.xl }]}>
          {ideas.map((destination) => {
            const at = pickedIds.indexOf(destination.id);
            return <IdeaCard key={destination.id} destination={destination} order={at < 0 ? null : at + 1} width={cell} onToggle={() => toggle(destination)} onRemove={() => void remove(destination)} />;
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', paddingTop: 48 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch' },
});
