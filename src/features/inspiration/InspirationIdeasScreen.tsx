import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { INSPIRATION } from '@/data/inspiration';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { likedInspirations, type InspirationDestination } from '@/domain/inspiration';
import { photoCredit } from '@/domain/placePhotos';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { setInspirationLiked } from '@/services/inspiration';
import { Button, Card, EmptyState, Icon, IconButton, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

const NONE: readonly string[] = [];

/** Formulaire « Nouveau voyage » avec la destination déjà remplie. */
export function newTripPathFor(destination: InspirationDestination): string {
  return `/trip/new?destination=${encodeURIComponent(destination.name)}`;
}

/** « Mes idées de voyage » : les destinations qui me tentent, et le pont vers « Créer un voyage ici ». */
export function InspirationIdeasScreen() {
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const me = useCurrentUser();
  const liked = useSession((state) => (me ? state.inspirationLikedByUser?.[me.id] : undefined)) ?? NONE;
  const ideas = likedInspirations(INSPIRATION, liked);

  const remove = async (destination: InspirationDestination) => {
    if (!me) return;
    try {
      await setInspirationLiked(me.id, destination.id, false);
      toast.show(t('inspiration.removed'));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('inspiration.ideasTitle')} subtitle={ideas.length > 0 ? tn('inspiration.ideasCount', ideas.length) : undefined} back />}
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
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
          {ideas.map((destination) => (
            <Card key={destination.id} padding="none" testID={`inspiration-idea-${destination.id}`}>
              <View style={[styles.photo, { backgroundColor: colors.surfaceAlt, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }]}>
                {destination.photo ? (
                  <Image
                    source={{ uri: destination.photo.url }}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                    accessibilityLabel={t('inspiration.photoA11y', { name: destination.name })}
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <Icon name="image-outline" size={32} tone="secondary" />
                )}
              </View>
              <View style={{ padding: spacing.lg, gap: spacing.xs }}>
                <View style={[styles.row, { gap: spacing.sm }]}>
                  <View style={styles.flex}>
                    <Text variant="title2" numberOfLines={2}>
                      {destination.name}
                    </Text>
                    <Text variant="subhead" tone="secondary">
                      {destination.country}
                    </Text>
                  </View>
                  <IconButton
                    icon="heart"
                    onPress={() => void remove(destination)}
                    accessibilityLabel={t('inspiration.remove', { name: destination.name })}
                    testID={`inspiration-remove-${destination.id}`}
                  />
                </View>
                <Text variant="callout">{destination.pitch}</Text>
                {destination.photo ? (
                  <Text variant="caption" tone="secondary" numberOfLines={1}>
                    {t('discover.place.photoCredit', { credit: photoCredit(destination.photo) })}
                  </Text>
                ) : null}
                <Button
                  title={t('inspiration.createTrip')}
                  icon="airplane-outline"
                  onPress={() => router.push(newTripPathFor(destination))}
                  accessibilityLabel={t('inspiration.createTripA11y', { name: destination.name })}
                  style={{ marginTop: spacing.sm }}
                  testID={`inspiration-create-${destination.id}`}
                />
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { height: 160, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
});
