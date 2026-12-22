import { router } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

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
import { photoCredit } from '@/domain/placePhotos';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { setInspirationLiked } from '@/services/inspiration';
import {
  Button,
  Card,
  CheckCircle,
  EmptyState,
  Icon,
  IconButton,
  PressableScale,
  Screen,
  ScreenHeader,
  Text,
  a11yState,
  useTheme,
  useToast,
} from '@/ui';

const NONE: readonly string[] = [];

/** Formulaire « Nouveau voyage » avec la destination déjà remplie par les idées cochées. */
export function newTripPathFor(destinations: readonly InspirationDestination[]): string {
  return `/trip/new?destination=${encodeURIComponent(tripDestinationFor(destinations))}`;
}

/** « Mes idées de voyage » : on coche les destinations qui tentent, puis UN bouton « Créer un voyage ». */
export function InspirationIdeasScreen() {
  const me = useCurrentUser();
  // Changer d'identité (« Je suis… ») : les cases cochées repartent de zéro.
  return <IdeasList key={me?.id ?? 'none'} meId={me?.id ?? null} />;
}

function IdeasList({ meId }: { meId: ID | null }) {
  const { colors, spacing, radius } = useTheme();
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

  return (
    <Screen
      scroll
      header={
        <View>
          <ScreenHeader
            title={t('inspiration.ideasTitle')}
            subtitle={ideas.length > 0 ? tn('inspiration.ideasCount', ideas.length) : undefined}
            back
          />
          {ideas.length > 0 ? (
            <View style={{ gap: spacing.xs, paddingBottom: spacing.md }}>
              <Button
                title={t('inspiration.createTrip')}
                icon="airplane-outline"
                disabled={picked.length === 0}
                onPress={() => router.push(newTripPathFor(picked))}
                accessibilityLabel={t('inspiration.createTripA11y')}
                testID="inspiration-create"
              />
              <Text variant="footnote" tone="secondary" align="center" testID="inspiration-hint">
                {hint}
              </Text>
            </View>
          ) : null}
        </View>
      }
      testID="inspiration-ideas-screen">
      {ideas.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title={t('inspiration.ideasEmptyTitle')}
          message={t('inspiration.ideasEmptyHint')}
          actionLabel={t('inspiration.explore')}
          onAction={() => router.replace('/inspiration')}
          testID="inspiration-ideas-empty"
        />
      ) : (
        <View style={{ gap: spacing.md, paddingBottom: spacing.xl }}>
          {ideas.map((destination) => {
            const checked = pickedIds.includes(destination.id);
            return (
              <Card key={destination.id} padding="none" testID={`inspiration-idea-${destination.id}`}>
                <View style={styles.row}>
                  <PressableScale
                    onPress={() => toggle(destination)}
                    scaleTo={0.98}
                    style={[styles.pick, { gap: spacing.md, padding: spacing.md }]}
                    accessibilityRole="checkbox"
                    accessibilityLabel={t('inspiration.pickA11y', { name: destination.name, country: destination.country })}
                    {...a11yState({ checked })}
                    testID={`inspiration-pick-${destination.id}`}>
                    <CheckCircle checked={checked} accessibilityLabel={destination.name} />
                    <View style={[styles.thumb, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}>
                      {destination.photo ? (
                        <Image
                          source={{ uri: destination.photo.url }}
                          style={StyleSheet.absoluteFill}
                          resizeMode="cover"
                          accessibilityLabel={t('inspiration.photoA11y', { name: destination.name })}
                          accessibilityIgnoresInvertColors
                        />
                      ) : (
                        <Icon name="image-outline" size={24} tone="secondary" />
                      )}
                    </View>
                    <View style={styles.flex}>
                      <Text variant="headline" numberOfLines={2}>
                        {destination.name}
                      </Text>
                      <Text variant="subhead" tone="secondary" numberOfLines={1}>
                        {destination.country}
                      </Text>
                      <Text variant="footnote" numberOfLines={2} style={{ marginTop: spacing.xs }}>
                        {destination.pitch}
                      </Text>
                      {destination.photo ? (
                        <Text variant="caption" tone="tertiary" numberOfLines={2} style={{ marginTop: spacing.xs }}>
                          {t('discover.place.photoCredit', { credit: photoCredit(destination.photo) })}
                        </Text>
                      ) : null}
                    </View>
                  </PressableScale>
                  <IconButton
                    icon="heart"
                    onPress={() => void remove(destination)}
                    accessibilityLabel={t('inspiration.remove', { name: destination.name })}
                    style={{ marginRight: spacing.xs }}
                    testID={`inspiration-remove-${destination.id}`}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  pick: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 72, height: 72, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
