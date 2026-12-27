import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition, ZoomIn } from 'react-native-reanimated';

import type { InspirationDestination } from '@/domain/inspiration';
import { photoCredit } from '@/domain/placePhotos';
import { t } from '@/i18n';
import { a11yState, Icon, PressableScale, RemoteImage, Text } from '@/ui';
import { brand } from '@/ui/brand';

import { lookOfDestination } from './envieLook';

/** Une idée gardée : on la touche pour la mettre dans le voyage ; son numéro est l'ordre des étapes. */
export function IdeaCard({ destination, order, width, onToggle, onRemove }: { destination: InspirationDestination; order: number | null; width: number; onToggle: () => void; onRemove: () => void }) {
  const look = lookOfDestination(destination.id);
  const picked = order !== null;
  return (
    <Animated.View layout={LinearTransition.duration(220)} style={{ width }} testID={`inspiration-idea-${destination.id}`}>
      <PressableScale
        onPress={onToggle}
        haptic="light"
        scaleTo={0.96}
        style={[styles.card, { backgroundColor: look.deep, borderColor: picked ? look.pop : look.deep }]}
        accessibilityRole="checkbox"
        accessibilityLabel={t('inspiration.pickA11y', { name: destination.name, country: destination.country })}
        {...a11yState({ checked: picked })}
        testID={`inspiration-pick-${destination.id}`}>
        <View style={styles.photo}>
          <Icon name="image-outline" size={34} color={look.pop} />
          {destination.photo ? (
            <RemoteImage source={{ uri: destination.photo.url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={t('inspiration.photoA11y', { name: destination.name })} accessibilityIgnoresInvertColors />
          ) : null}
        </View>
        <View style={styles.words}>
          <Text variant="caption" weight="bold" numberOfLines={1} style={{ color: look.pop }}>
            {destination.country}
          </Text>
          <Text variant="headline" weight="bold" numberOfLines={2} style={{ color: brand.colors.sable }}>
            {destination.name}
          </Text>
          <Text variant="footnote" numberOfLines={3} style={{ color: brand.colors.sable }}>
            {destination.pitch}
          </Text>
          {destination.photo ? (
            <Text variant="caption" numberOfLines={3} style={[styles.credit, { color: brand.colors.sable }]}>
              {t('discover.place.photoCredit', { credit: photoCredit(destination.photo) })}
            </Text>
          ) : null}
        </View>
      </PressableScale>
      <View style={styles.order} pointerEvents="none">
        {picked ? (
          <Animated.View entering={ZoomIn.springify().damping(12)} style={[styles.dot, { backgroundColor: look.pop, borderColor: look.pop }]}>
            <Text variant="headline" weight="bold" maxFontSizeMultiplier={1.1} style={{ color: brand.colors.nuit }}>
              {order}
            </Text>
          </Animated.View>
        ) : (
          <View style={[styles.dot, { backgroundColor: `${brand.colors.nuit}59`, borderColor: brand.colors.sable }]} />
        )}
      </View>
      <PressableScale onPress={onRemove} accessibilityRole="button" accessibilityLabel={t('inspiration.remove', { name: destination.name })} style={styles.remove} testID={`inspiration-remove-${destination.id}`}>
        <View style={[styles.dot, { backgroundColor: brand.colors.sable, borderColor: brand.colors.sable }]}>
          <Icon name="heart" size={18} color={brand.colors.corail} />
        </View>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { flexGrow: 1, borderRadius: 24, borderWidth: 4, overflow: 'hidden' },
  photo: { height: 150, alignItems: 'center', justifyContent: 'center' },
  words: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 2 },
  credit: { opacity: 0.72, marginTop: 4 },
  order: { position: 'absolute', left: 12, top: 12 },
  dot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  // Zone de 44 autour du cœur.
  remove: { position: 'absolute', right: 6, top: 6, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
