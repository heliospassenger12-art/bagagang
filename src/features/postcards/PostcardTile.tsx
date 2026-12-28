import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { deliveredCount } from '@/domain/postcardDelivery';
import { POSTCARD_RATIO, cardSize, normalizeDesign } from '@/domain/postcards';
import type { Postcard, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setPostcardShare } from '@/services/postcards';
import { Card, Icon, IconButton, roundColor, Text, VisibilityControl, useTheme } from '@/ui';

import { PostcardFront } from './render/PostcardFront';

export interface PostcardTileProps {
  postcard: Postcard;
  /** Identité affichée. */
  me: User;
  members: User[];
  /** Auteur de la carte, quand ce n'est pas l'identité affichée. */
  owner: User | undefined;
  /** Rang dans la grille : la couleur derrière la carte. */
  index?: number;
  /** Largeur de la tuile en points (la grille la calcule). */
  width: number;
  /** Toucher la carte : ouvre sa fiche. */
  onOpen: (postcard: Postcard) => void;
  /** Bouton « … » (réservé à l'auteur) : Ouvrir / Modifier / Dupliquer / Supprimer. */
  onMore?: (postcard: Postcard) => void;
}

/**
 * Une carte postale dans la grille : son vrai rendu (pas une image figée), son titre, son auteur
 * quand ce n'est pas l'identité affichée, et son état privé / partagé toujours visible.
 */
export function PostcardTile({ postcard, me, members, owner, index = 0, width, onOpen, onMore }: PostcardTileProps) {
  const { spacing, radius } = useTheme();
  // Le dessin enregistré est toujours remis d'aplomb avant d'être dessiné (vieille carte, champ manquant).
  const design = useMemo(() => normalizeDesign(postcard.design), [postcard.design]);
  const mine = postcard.ownerId === me.id;
  const sent = mine ? deliveredCount(postcard.sends) : 0;

  // La vignette occupe toujours la place d'une carte couchée ; une carte debout y est centrée.
  const inner = Math.max(0, width - spacing.sm * 2);
  const boxHeight = inner / POSTCARD_RATIO;
  const shape = cardSize(design.orientation, 100);
  const cardWidth = Math.min(inner, (boxHeight * shape.width) / shape.height);

  return (
    <Card padding="none" style={{ width }} testID={`postcard-card-${postcard.id}`}>
      {/* La vignette ouvre aussi la carte. Pour un lecteur d'écran, un seul bouton suffit : celui du titre. */}
      <Pressable
        onPress={() => onOpen(postcard)}
        style={[
          styles.thumb,
          {
            height: boxHeight + spacing.sm * 2,
            backgroundColor: roundColor(index).fill,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
          },
        ]}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        tabIndex={-1}
        testID={`postcard-thumb-${postcard.id}`}>
        {cardWidth > 0 ? (
          <View style={[styles.card, { transform: [{ rotate: index % 2 ? '2deg' : '-2deg' }, { scale: 0.94 }] }]}>
            <PostcardFront design={design} width={cardWidth} fast />
          </View>
        ) : null}
      </Pressable>

      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs, gap: spacing.xs }}>
        <Pressable
          onPress={() => onOpen(postcard)}
          style={styles.texts}
          accessibilityRole="button"
          accessibilityLabel={t('postcards.list.openCard', { title: postcard.title })}
          testID={`postcard-open-${postcard.id}`}>
          <Text variant="subhead" weight="semibold" numberOfLines={2}>
            {postcard.title}
          </Text>
          {!mine && owner ? (
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {t('postcards.list.by', { name: owner.name })}
            </Text>
          ) : null}
          {sent > 0 ? (
            <View style={[styles.sent, { gap: 4 }]}>
              <Icon name="paper-plane-outline" size={12} tone="secondary" />
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {t('postcards.list.sentCount', { count: sent })}
              </Text>
            </View>
          ) : null}
        </Pressable>
        {/* Privé / partagé : toujours visible ; seul l'auteur peut le changer (revérifié par le service). */}
        <View style={styles.footer}>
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
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: '0px 3px 10px #00000040' },
  thumb: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  // Zone de toucher d'au moins 44 pt, même avec un titre d'une seule ligne.
  texts: { minHeight: 44, justifyContent: 'center', gap: 2 },
  sent: { flexDirection: 'row', alignItems: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
});
