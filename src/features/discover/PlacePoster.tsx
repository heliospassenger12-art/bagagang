import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { thumbUrl } from '@/domain/placePhotos';
import type { RankedPlace } from '@/domain/places';
import { t } from '@/i18n';
import { elevation, Icon, PressableScale, RemoteImage, Text, useTheme } from '@/ui';

import { awayLabel, KIND_ICONS, kindLabel, type AwayFrom } from './discoverDisplay';
import { kindDrawing } from './kindArt';
import { usePlacePhoto } from './usePlacePhoto';

/** Une carte d'un lieu, l'image partout et le nom dessus (photo créditée sur la fiche, sinon le dessin de son genre). */
export function PlacePoster({ entry, width, height, selected = false, from, onPress, onLongPress, testID }: { entry: Pick<RankedPlace, 'place' | 'distanceMeters'>; width: number; height: number; selected?: boolean; from?: AwayFrom; onPress: () => void; /** Dans la discussion : le menu du message. */ onLongPress?: () => void; testID: string }) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const { place, distanceMeters } = entry;
  const photo = usePlacePhoto(place);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const shown = photo && failedUrl !== photo.url ? photo : null;
  const drawing = shown ? null : kindDrawing(place);
  const facts = [kindLabel(place.kind, place.topKind, place.name), distanceMeters !== null ? awayLabel(distanceMeters, from) : null].filter(Boolean).join(' · ');
  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}. ${facts}`}
      accessibilityState={{ selected }}
      style={[elevation(theme, 'md'), { width, height, borderRadius: radius.xl, backgroundColor: colors.surfaceAlt }]}
      testID={testID}>
      <View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: radius.xl, borderWidth: selected ? 4 : 3, borderColor: selected ? colors.accent : colors.surface }]}>
        <Icon name={KIND_ICONS[place.kind]} size={40} tone="primary" />
        {shown ? (
          <RemoteImage source={{ uri: thumbUrl(shown, 500) }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailedUrl(shown.url)} accessibilityIgnoresInvertColors />
        ) : drawing ? (
          <Image source={drawing.mini} style={styles.drawing} resizeMode="cover" accessibilityIgnoresInvertColors />
        ) : null}
        <LinearGradient colors={['transparent', colors.overlay, colors.overlay]} locations={[0.35, 0.72, 1]} style={StyleSheet.absoluteFill} />
        {shown?.illustration || drawing ? (
          <View style={[styles.badge, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}>
            <Text variant="caption" weight="semibold" style={{ color: colors.onInverseSurface }}>
              {t('discover.place.illustration')}
            </Text>
          </View>
        ) : null}
        <View style={[styles.words, { padding: spacing.md }]}>
          <Text variant="headline" numberOfLines={2} maxFontSizeMultiplier={1.2} style={{ color: colors.onMedia }}>
            {place.name}
          </Text>
          <Text variant="footnote" numberOfLines={2} maxFontSizeMultiplier={1.2} style={{ color: colors.onMedia }}>
            {facts}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  drawing: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  words: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  badge: { position: 'absolute', top: 8, left: 8, paddingVertical: 2, opacity: 0.9 },
});
