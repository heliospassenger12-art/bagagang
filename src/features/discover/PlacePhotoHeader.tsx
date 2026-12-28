import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { photoCredit } from '@/domain/placePhotos';
import type { Place } from '@/domain/places';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { PressableScale, RemoteImage, Text, useTheme } from '@/ui';

import { kindLabel } from './discoverDisplay';
import { kindDrawing } from './kindArt';
import { usePlacePhoto } from './usePlacePhoto';

/** Le dessin BagaGang du genre d'un lieu sans photo, annoncé comme tel ; rien si aucun ne dirait juste. */
export function PlaceDrawing({ place }: { place: Place }) {
  const { colors, radius, spacing } = useTheme();
  const drawing = kindDrawing(place);
  if (!drawing) return null;
  const kind = kindLabel(place.kind, place.topKind, place.name);
  return (
    <View style={{ gap: spacing.xs }} testID="place-drawing">
      <Image
        source={drawing.full}
        style={[styles.image, styles.drawing, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}
        resizeMode="cover"
        accessibilityLabel={t('discover.place.illustrationA11y', { dish: kind })}
        accessibilityIgnoresInvertColors
      />
      <View
        style={[styles.badge, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden>
        <Text variant="footnote" weight="semibold" style={{ color: colors.onInverseSurface }} numberOfLines={1}>
          {t('discover.place.illustration')}
        </Text>
      </View>
      <Text variant="caption" tone="tertiary">
        {t('discover.place.drawingHint')}
      </Text>
    </View>
  );
}

/**
 * Grande photo en tête de la fiche d'un lieu, avec l'auteur et la licence JUSTE EN DESSOUS
 * (obligatoire pour les photos de Wikimedia Commons). Toucher le crédit ouvre la page de la photo.
 * Sans photo (ou si elle ne charge pas) : le dessin BagaGang de son genre, annoncé comme tel. Une ILLUSTRATION (plat typique)
 * est annoncée sur l'image et en toutes lettres : « ce n'est pas une photo du lieu ».
 */
export function PlacePhotoHeader({ place }: { place: Place }) {
  const { colors, radius, spacing } = useTheme();
  const photo = usePlacePhoto(place);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!photo || failedUrl === photo.url) {
    return <PlaceDrawing place={place} />;
  }
  const credit = photoCredit(photo);
  return (
    <View style={{ gap: spacing.xs }} testID="place-photo">
      <RemoteImage
        source={{ uri: photo.url }}
        style={[styles.image, { aspectRatio: Math.max(1.2, photo.width / photo.height), borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}
        resizeMode="cover"
        onError={() => setFailedUrl(photo.url)}
        accessibilityLabel={
          photo.illustration
            ? t('discover.place.illustrationA11y', { dish: photo.illustration })
            : t('discover.place.photoA11y', { name: place.name })
        }
        accessibilityIgnoresInvertColors
      />
      {photo.illustration ? (
        <View
          style={[styles.badge, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          testID="place-photo-illustration">
          <Text variant="footnote" weight="semibold" style={{ color: colors.onInverseSurface }} numberOfLines={1}>
            {t('discover.place.illustrationOf', { dish: photo.illustration })}
          </Text>
        </View>
      ) : null}
      {photo.illustration ? (
        <Text variant="footnote" tone="secondary">
          {t('discover.place.illustrationHint')}
        </Text>
      ) : null}
      <PressableScale
        onPress={() => void openOfficialLink(photo.pageUrl)}
        accessibilityRole="link"
        accessibilityLabel={t('discover.place.photoCreditA11y', { credit })}
        style={styles.credit}
        testID="place-photo-credit">
        <Text variant="caption" tone="tertiary" numberOfLines={2}>
          {t('discover.place.photoCredit', { credit })}
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', maxHeight: 240 },
  drawing: { height: 240 },
  credit: { minHeight: 44, justifyContent: 'center' },
  badge: { position: 'absolute', top: 8, left: 8, paddingVertical: 4, opacity: 0.9 },
});
