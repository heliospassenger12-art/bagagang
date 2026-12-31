import { router, type Href } from 'expo-router';
import { memo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { messagePreview } from '@/domain/chat';
import { deviceTimeZone, formatTime } from '@/domain/dates';
import { journeyIn } from '@/domain/onTheWay';
import { placeIn } from '@/domain/sharedPlace';
import type { ChatMessage, ID, Trip, User } from '@/domain/types';
import { PlacePoster } from '@/features/discover/PlacePoster';
import { JourneyMessageCard } from '@/features/journey/JourneyMessageCard';
import { t } from '@/i18n';
import { Avatar, hairline, Icon, Text, useTheme, type IconName } from '@/ui';

import { AttachmentCard } from './AttachmentCard';
import { attachmentPath, DOUBLE_TAP_EMOJI, isDoubleTap, quoteSnippet, reactionEntries, shouldAddHeart, type ReceiptState } from './chatModel';
import { MediaThumbnail } from './MediaThumbnail';
import { ReactionChips } from './ReactionChips';
import { ReplyQuote } from './ReplyQuote';

export interface MessageBubbleProps {
  message: ChatMessage;
  /** Message de l'identité affichée : à droite, dans la couleur principale. */
  mine: boolean;
  /** Message collé au précédent du même auteur : ni nom ni avatar. */
  grouped: boolean;
  sender: User | undefined;
  senderName: string;
  /** État d'envoi / de lecture, affiché seulement sur mes messages. */
  receipt: ReceiptState;
  /** L'envoi ne passe pas (hors réseau) : « En attente » s'écrit en toutes lettres. */
  stuck: boolean;
  /** Message cité : `undefined` = pas de citation ; `null` = le message cité a été supprimé. */
  quoted: ChatMessage | null | undefined;
  quotedAuthorName: string;
  /** Le message cité vient d'une personne bloquée : son texte n'est pas montré. */
  quotedHidden?: boolean;
  currentUserId: ID;
  trip: Trip;
  /** Largeur maximale d'une vignette photo/vidéo. */
  maxMediaWidth: number;
  onLongPress: (message: ChatMessage) => void;
  /** `liked` : cœur posé par un double tap (petite vibration « J'aime »). */
  onToggleReaction: (message: ChatMessage, emoji: string, options?: { liked?: boolean }) => void;
  onOpenMedia: (message: ChatMessage) => void;
}

const RECEIPT_ICON: Record<ReceiptState, IconName> = {
  pending: 'time-outline',
  sent: 'checkmark',
  read: 'checkmark-done',
};

const AVATAR = 28;
/** Hauteur de la carte d'un lieu. */
const POSTER = 150;

/**
 * Une bulle du fil : texte, photo/vidéo ou élément partagé, avec la citation
 * éventuelle, l'heure, l'état d'envoi (mes messages) et les réactions.
 * Appui long = menu du message (réagir, répondre, copier, supprimer).
 */
function MessageBubbleBase({
  message,
  mine,
  grouped,
  sender,
  senderName,
  receipt,
  stuck,
  quoted,
  quotedAuthorName,
  quotedHidden = false,
  currentUserId,
  trip,
  maxMediaWidth,
  onLongPress,
  onToggleReaction,
  onOpenMedia,
}: MessageBubbleProps) {
  const { colors, spacing, radius } = useTheme();
  const isMedia = message.kind === 'photo' || message.kind === 'video';
  // Photo, vidéo ou carte d'un élément partagé : le contenu va presque jusqu'au bord de la bulle.
  const framed = isMedia || (message.kind === 'attachment' && !!message.attachment);
  const journey = journeyIn(message);
  const place = placeIn(message);
  // Un trajet ou un lieu se montre par sa carte ; son texte n'est là que pour une ancienne version de l'app.
  const text = journey || place ? '' : message.text.trim();
  const time = formatTime(message.createdAt, deviceTimeZone());
  const status = mine ? t(`chat.status.${receipt}`) : null;
  const reactions = reactionEntries(message.reactions, currentUserId);
  const longPress = () => onLongPress(message);
  // Double tap sur la bulle : un cœur (jamais retiré par un double tap, voir `shouldAddHeart`).
  const lastTapAt = useRef<number | null>(null);
  const addHeart = () => {
    if (shouldAddHeart(message, currentUserId)) onToggleReaction(message, DOUBLE_TAP_EMOJI, { liked: true });
  };
  const press = () => {
    const now = Date.now();
    if (isDoubleTap(lastTapAt.current, now)) {
      lastTapAt.current = null;
      addHeart();
    } else {
      lastTapAt.current = now;
    }
  };
  const tone = mine ? 'onPrimary' : 'default';

  return (
    <View
      testID="chat-message"
      style={[
        styles.row,
        { marginTop: grouped ? 2 : spacing.sm, paddingHorizontal: spacing.md },
        mine ? styles.rowMine : null,
      ]}>
      {/* Colonne de l'avatar : toujours réservée pour que les bulles d'un même auteur restent alignées. */}
      {mine ? null : (
        <View style={[styles.avatarColumn, { marginRight: spacing.sm }]}>
          {grouped ? null : <Avatar name={sender?.name ?? '?'} color={sender?.color ?? colors.textTertiary} avatar={sender?.avatar} size={AVATAR} />}
        </View>
      )}

      <View style={[styles.column, mine ? styles.columnMine : null]}>
        {!mine && !grouped ? (
          <Text variant="caption" weight="semibold" tone="secondary" style={{ marginBottom: 2, marginLeft: spacing.xs }}>
            {senderName}
          </Text>
        ) : null}

        <Pressable
          onPress={press}
          onLongPress={longPress}
          delayLongPress={350}
          accessibilityActions={[{ name: 'like', label: t('chat.bubble.likeAction') }]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'like') addHeart();
          }}
          accessibilityRole="button"
          accessibilityLabel={[messagePreview(message, senderName), time, ...(status ? [status] : [])].join(', ')}
          accessibilityHint={t('chat.bubble.hint')}
          testID={mine ? 'chat-bubble-mine' : 'chat-bubble-other'}
          style={[
            styles.bubble,
            {
              borderRadius: radius.xl,
              padding: framed ? spacing.xs : spacing.sm,
              paddingHorizontal: framed ? spacing.xs : spacing.md,
              backgroundColor: mine ? colors.primary : colors.surface,
              borderColor: mine ? colors.primary : colors.border,
            },
            // Petit coin « pointu » du côté de l'auteur, comme une bulle de bande dessinée.
            mine ? { borderBottomRightRadius: radius.sm / 2 } : { borderTopLeftRadius: grouped ? radius.xl : radius.sm / 2 },
          ]}>
          {quoted !== undefined ? (
            <ReplyQuote
              authorName={quotedAuthorName}
              snippet={quoted ? (quotedHidden ? t('chat.moderation.hiddenQuote') : quoteSnippet(quoted)) : null}
              onPrimary={mine}
            />
          ) : null}

          {isMedia ? (
            <MediaThumbnail
              message={message}
              senderName={senderName}
              mine={mine}
              maxWidth={maxMediaWidth}
              onPress={() => onOpenMedia(message)}
              onLongPress={longPress}
            />
          ) : null}

          {journey ? (
            <JourneyMessageCard
              attachment={journey}
              tripId={trip.id}
              messageId={message.id}
              name={mine ? t('journey.you') : senderName}
              width={maxMediaWidth}
              onPrimary={mine}
              onLongPress={longPress}
            />
          ) : place ? (
            <PlacePoster
              entry={{ place: place.place, distanceMeters: null }}
              width={maxMediaWidth}
              height={POSTER}
              onPress={() => router.push(attachmentPath(trip.id, place) as Href)}
              onLongPress={longPress}
              testID="chat-attachment-place"
            />
          ) : message.kind === 'attachment' && message.attachment && message.attachment.type !== 'journey' && message.attachment.type !== 'place' ? (
            <AttachmentCard
              attachment={message.attachment}
              trip={trip}
              currentUserId={currentUserId}
              width={maxMediaWidth}
              onPrimary={mine}
              onLongPress={longPress}
            />
          ) : null}

          {text ? (
            <Text
              variant="body"
              tone={tone}
              style={framed ? { marginTop: spacing.xs, marginHorizontal: spacing.sm } : null}>
              {text}
            </Text>
          ) : null}

          <View style={[styles.meta, { gap: spacing.xs, marginHorizontal: framed ? spacing.sm : 0 }]}>
            <Text variant="caption" tone={mine ? 'onPrimary' : 'tertiary'} style={mine ? styles.metaMine : null}>
              {stuck ? `${t('chat.bubble.waiting')} · ${time}` : time}
            </Text>
            {status ? (
              <View testID={`chat-status-${receipt}`}>
                <Icon name={RECEIPT_ICON[receipt]} size={15} color={colors.onPrimary} accessibilityLabel={status} />
              </View>
            ) : null}
          </View>
        </Pressable>

        <ReactionChips entries={reactions} alignEnd={mine} onToggle={(emoji) => onToggleReaction(message, emoji)} />
      </View>
    </View>
  );
}

/** `memo` : pendant qu'on tape un message, les bulles déjà affichées ne sont pas redessinées. */
export const MessageBubble = memo(MessageBubbleBase);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  rowMine: { justifyContent: 'flex-end' },
  avatarColumn: { width: AVATAR, paddingTop: 18 },
  column: { flexShrink: 1, maxWidth: '82%', alignItems: 'flex-start' },
  columnMine: { alignItems: 'flex-end' },
  bubble: { borderWidth: hairline, minWidth: 64 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 2 },
  metaMine: { opacity: 0.85 },
});
