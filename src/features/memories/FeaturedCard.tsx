import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { FeaturedMemory } from '@/domain/memories';
import { clockDuration } from '@/domain/montage';
import { cardSize, normalizeDesign } from '@/domain/postcards';
import type { Album, ID, User, Visibility } from '@/domain/types';
import { formatDuration, previewFile } from '@/features/albums/albumModel';
import { authorText } from '@/features/albums/albumText';
import { MontageThumbnail } from '@/features/montage';
import { PostcardFront } from '@/features/postcards';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { Card, Icon, Text, useTheme, VisibilityBadge, visibilityMeta, type IconName } from '@/ui';

export interface FeaturedCardProps {
  item: FeaturedMemory;
  /** Albums visibles, par identifiant : une vidéo d'album reprend le badge de son album. */
  albumsById: ReadonlyMap<ID, Album>;
  usersById: Record<ID, User>;
  /** Identité affichée. */
  meId: ID;
  width: number;
  onPress: (item: FeaturedMemory) => void;
}

/** Hauteur de l'image en haut de la carte. */
const MEDIA_HEIGHT = 156;
/** Marge autour d'une carte postale dessinée dans ce cadre. */
const CARD_MARGIN = 10;

interface Display {
  icon: IconName;
  kind: string;
  title: string;
  detail: string;
  visibility: Visibility;
  sharedWith: number;
}

/** Une carte de la rangée « À la une » : une carte postale, un montage terminé ou une vidéo d'album. */
export function FeaturedCard({ item, albumsById, usersById, meId, width, onPress }: FeaturedCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;

  const display: Display = useMemo(() => {
    if (item.kind === 'postcard') {
      const owner = usersById[item.postcard.ownerId];
      return {
        icon: 'mail-outline',
        kind: t('memories.featured.postcard'),
        title: item.postcard.title,
        detail:
          item.postcard.ownerId !== meId && owner
            ? `${item.trip.name} · ${t('memories.featured.by', { name: owner.name })}`
            : item.trip.name,
        visibility: item.postcard.visibility,
        sharedWith: item.postcard.sharedWith.length,
      };
    }
    if (item.kind === 'montage') {
      const duration = clockDuration(item.montage.resultDurationMs);
      return {
        icon: 'film-outline',
        kind: t('memories.featured.montage'),
        title: item.montage.title,
        detail: duration ? `${item.trip.name} · ${duration}` : item.trip.name,
        visibility: item.montage.visibility,
        sharedWith: item.montage.sharedWith.length,
      };
    }
    const album = albumsById.get(item.media.albumId);
    return {
      icon: 'videocam-outline',
      kind: t('memories.featured.video'),
      title: authorText(item.media, usersById[item.media.authorId], meId),
      detail: album ? `${item.trip.name} · ${album.name}` : item.trip.name,
      // Un média suit son album (toujours visible ici, sinon le média ne serait pas dans la liste).
      visibility: album?.visibility ?? 'private',
      sharedWith: album?.sharedWith.length ?? 0,
    };
  }, [item, albumsById, usersById, meId]);

  // Image d'une vidéo d'album illisible (fichier supprimé, page web rechargée) : on montre le pictogramme.
  const [failedUri, setFailedUri] = useState<string | null>(null);

  // Le dessin enregistré est toujours remis d'aplomb avant d'être dessiné.
  const design = useMemo(() => (item.kind === 'postcard' ? normalizeDesign(item.postcard.design) : null), [item]);

  let media = null;
  if (item.kind === 'postcard' && design) {
    const shape = cardSize(design.orientation, 100);
    const maxHeight = MEDIA_HEIGHT - CARD_MARGIN * 2;
    const cardWidth = Math.max(0, Math.min(width - CARD_MARGIN * 2, (maxHeight * shape.width) / shape.height));
    media = cardWidth > 0 ? <PostcardFront design={design} width={cardWidth} fast /> : null;
  } else if (item.kind === 'montage') {
    media = <MontageThumbnail montage={item.montage} width="100%" height={MEDIA_HEIGHT} square />;
  } else if (item.kind === 'video') {
    const uri = uriFor(previewFile(item.media));
    const duration = formatDuration(item.media.durationMs);
    media = (
      <>
        {/* Sans miniature (fichier illisible), le bouton « lecture » suffit : pas de second pictogramme dessous. */}
        {uri && uri !== failedUri ? (
          <Image
            source={{ uri }}
            onError={() => setFailedUri(uri)}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={item.media.id}
            transition={120}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View style={[styles.play, { backgroundColor: colors.overlay }]}>
          <Icon name="play" size={22} color={colors.onMedia} />
        </View>
        {duration ? (
          <View style={[styles.duration, { left: spacing.sm, bottom: spacing.sm, backgroundColor: colors.overlay }]}>
            <Text variant="caption" weight="semibold" style={{ color: colors.onMedia }}>
              {duration}
            </Text>
          </View>
        ) : null}
      </>
    );
  }

  return (
    <Card
      onPress={() => onPress(item)}
      padding="none"
      style={{ width }}
      accessibilityLabel={t('memories.featured.open', {
        kind: display.kind,
        title: display.title,
        trip: item.trip.name,
        visibility: visibilityMeta(theme, display.visibility).label,
      })}
      testID={`memories-featured-${item.kind}-${item.key.split(':')[1]}`}>
      <View
        style={[
          styles.media,
          {
            height: MEDIA_HEIGHT,
            backgroundColor: colors.surfaceAlt,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
          },
        ]}>
        {media}
        {/* Privé / partagé : toujours visible, même sur une vignette. */}
        <VisibilityBadge
          visibility={display.visibility}
          sharedWithCount={display.sharedWith}
          compact
          style={[styles.badge, { top: spacing.sm, right: spacing.sm }]}
        />
      </View>
      <View style={{ padding: spacing.md, gap: 2 }}>
        <View style={[styles.kind, { gap: spacing.xs }]}>
          <Icon name={display.icon} size={14} tone="primary" />
          <Text variant="caption" weight="semibold" tone="primary" numberOfLines={1}>
            {display.kind}
          </Text>
        </View>
        <Text variant="headline" numberOfLines={1}>
          {display.title}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={1}>
          {display.detail}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  media: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute' },
  kind: { flexDirection: 'row', alignItems: 'center' },
  play: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  duration: { position: 'absolute', paddingHorizontal: 6, height: 20, borderRadius: 10, justifyContent: 'center' },
});
