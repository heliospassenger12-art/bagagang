import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { deviceTimeZone, formatDayShort, zonedDayOf } from '@/domain/dates';
import { cardSize, normalizeDesign } from '@/domain/postcards';
import type { Postcard, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setPostcardShare } from '@/services/postcards';
import { Card, IconButton, Text, VisibilityControl, useTheme } from '@/ui';

import { PostcardFront } from './render/PostcardFront';

export interface PostcardCardProps {
  postcard: Postcard;
  /** Identité affichée. */
  me: User;
  members: User[];
  /** Auteur de la carte, quand ce n'est pas l'identité affichée. */
  owner: User | undefined;
  /** Toucher la carte (ouvre l'éditeur pour son auteur, l'aperçu pour les autres). */
  onOpen: (postcard: Postcard) => void;
  /** Bouton « … » (réservé à l'auteur) : ouvre le menu Aperçu / Modifier / Dupliquer / Supprimer. */
  onMore?: (postcard: Postcard) => void;
}

const THUMB_BOX = 112;
const THUMB_HEIGHT = 80;

/** Une carte postale dans la liste : sa vignette (le vrai rendu), son titre et son état privé / partagé. */
export function PostcardCard({ postcard, me, members, owner, onOpen, onMore }: PostcardCardProps) {
  const { spacing } = useTheme();
  // Le dessin enregistré est toujours remis d'aplomb avant d'être dessiné (vieille carte, champ manquant).
  const design = useMemo(() => normalizeDesign(postcard.design), [postcard.design]);
  const shape = cardSize(design.orientation, 100);
  const width = Math.min(THUMB_BOX, (THUMB_HEIGHT * shape.width) / shape.height);
  const mine = postcard.ownerId === me.id;
  const day = formatDayShort(zonedDayOf(postcard.updatedAt, deviceTimeZone()));

  return (
    <Card padding="sm" testID={`postcard-card-${postcard.id}`}>
      <View style={[styles.row, { gap: spacing.md }]}>
        {/* La vignette ouvre aussi la carte. Pour un lecteur d'écran, un seul bouton suffit : celui du titre. */}
        <Pressable
          onPress={() => onOpen(postcard)}
          style={styles.thumb}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          tabIndex={-1}
          testID={`postcard-thumb-${postcard.id}`}>
          <PostcardFront design={design} width={width} fast />
        </Pressable>
        <View style={[styles.grow, { gap: spacing.xs }]}>
          <Pressable
            onPress={() => onOpen(postcard)}
            style={[styles.texts, { gap: 2 }]}
            accessibilityRole="button"
            accessibilityLabel={t('postcards.list.openCard', { title: postcard.title })}
            testID={`postcard-open-${postcard.id}`}>
            <Text variant="headline" numberOfLines={2}>
              {postcard.title}
            </Text>
            {!mine && owner ? (
              <Text variant="footnote" tone="secondary" numberOfLines={1}>
                {t('postcards.list.by', { name: owner.name })}
              </Text>
            ) : null}
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {t('postcards.list.updated', { date: day })}
            </Text>
          </Pressable>
          {/* Sous le titre, pour lui laisser toute la largeur : l'état privé / partagé et le menu. */}
          <View style={[styles.row, styles.footer, { gap: spacing.sm }]}>
            {/* Privé / partagé : toujours visible ; seul l'auteur peut le changer (revérifié par le service). */}
            <VisibilityControl
              value={{ visibility: postcard.visibility, sharedWith: postcard.sharedWith }}
              onChange={mine ? (next) => setPostcardShare(postcard.id, next, me.id).then(() => undefined) : undefined}
              members={members}
              ownerId={postcard.ownerId}
              currentUserId={me.id}
              ownerName={owner?.name}
              describeError={errorMessage}
              testID={`postcard-visibility-${postcard.id}`}
            />
            {mine && onMore ? (
              <IconButton
                icon="ellipsis-horizontal"
                onPress={() => onMore(postcard)}
                accessibilityLabel={t('postcards.list.more', { title: postcard.title })}
                testID={`postcard-more-${postcard.id}`}
              />
            ) : null}
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  thumb: { width: THUMB_BOX, height: THUMB_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  // Zone de toucher d'au moins 44 pt, même avec un titre d'une seule ligne.
  texts: { minHeight: 44, justifyContent: 'center' },
  footer: { justifyContent: 'space-between' },
});
