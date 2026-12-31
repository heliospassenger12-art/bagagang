import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import { deviceTimeZone } from '@/domain/dates';
import { canView } from '@/domain/permissions';
import type { ID, ItemAttachment, Shareable, Trip } from '@/domain/types';
import { stepWhen } from '@/features/planning/excursionDisplay';
import { t, type TKey } from '@/i18n';
import { Icon, Text, useTheme, useToast, type IconName } from '@/ui';

import { attachmentPath } from './chatModel';

export interface AttachmentCardProps {
  attachment: ItemAttachment;
  trip: Trip;
  /** Identité affichée : c'est POUR ELLE qu'on vérifie le droit de voir. */
  currentUserId: ID;
  /** Largeur de la carte (la même que celle d'une vignette photo) : le titre a ainsi la place de s'écrire. */
  width: number;
  /** Carte posée dans une de MES bulles (fond de couleur). */
  onPrimary: boolean;
  onLongPress: () => void;
}

const META: Record<ItemAttachment['type'], { icon: IconName; label: TKey }> = {
  expense: { icon: 'wallet-outline', label: 'chat.attachment.expense' },
  ticket: { icon: 'ticket-outline', label: 'chat.attachment.ticket' },
  checklist: { icon: 'checkbox-outline', label: 'chat.attachment.checklist' },
  album: { icon: 'images-outline', label: 'chat.attachment.album' },
  planEvent: { icon: 'calendar-outline', label: 'chat.attachment.planEvent' },
};

/**
 * Élément de l'app envoyé dans le chat (dépense, billet, liste, album,
 * événement). Le message ne contient qu'une RÉFÉRENCE : le titre est relu
 * dans la base à chaque affichage, et seulement si l'identité affichée a le
 * droit de voir l'élément. Si son propriétaire l'a repassé en privé, la carte
 * devient neutre (« Élément privé ») et ne révèle rien.
 */
export function AttachmentCard({ attachment, trip, currentUserId, width, onPrimary, onLongPress }: AttachmentCardProps) {
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();

  // Une seule de ces lectures correspond au type de la pièce jointe ; les autres reçoivent `null`.
  const expense = useRow('expenses', attachment.type === 'expense' ? attachment.refId : null);
  const ticket = useRow('tickets', attachment.type === 'ticket' ? attachment.refId : null);
  const checklist = useRow('checklists', attachment.type === 'checklist' ? attachment.refId : null);
  const album = useRow('albums', attachment.type === 'album' ? attachment.refId : null);
  const planEvent = useRow('planEvents', attachment.type === 'planEvent' ? attachment.refId : null);

  const row: (Shareable & { tripId: ID }) | undefined = expense ?? ticket ?? checklist ?? album ?? planEvent;
  const title = expense?.title ?? ticket?.title ?? checklist?.title ?? album?.name ?? planEvent?.title ?? '';

  const exists = !!row && row.tripId === trip.id;
  const visible = exists && canView(row, currentUserId, trip);
  // Une étape dit son jour et son heure, relus eux aussi : la carte suit si elle est décalée.
  const when = visible && planEvent ? stepWhen(planEvent, deviceTimeZone(), trip) : null;
  const meta = META[attachment.type];
  const kind = t(meta.label);

  const open = () => {
    if (visible) {
      router.push(attachmentPath(trip.id, attachment) as Href);
      return;
    }
    toast.show(exists ? t('chat.attachment.privateHint') : t('common.errors.notFound'));
  };

  const label = visible
    ? t('chat.attachment.open', { kind, title: when ? `${title}, ${when}` : title })
    : exists
      ? t('chat.attachment.privateTitle')
      : t('chat.attachment.deletedTitle');

  const ink = onPrimary ? colors.onPrimary : colors.text;
  const tone = onPrimary ? 'onPrimary' : 'default';
  return (
    <Pressable
      onPress={open}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={visible ? `chat-attachment-${attachment.type}` : 'chat-attachment-private'}
      style={[
        styles.card,
        {
          width,
          gap: spacing.md,
          padding: spacing.sm,
          borderRadius: radius.md,
          backgroundColor: onPrimary ? undefined : colors.surfaceAlt,
        },
      ]}>
      {onPrimary ? <View style={[StyleSheet.absoluteFill, styles.veil, { backgroundColor: colors.onPrimary }]} /> : null}
      <View
        style={[
          styles.icon,
          { borderRadius: radius.sm, backgroundColor: visible ? colors.primarySoft : colors.privateSoft },
        ]}>
        <Icon
          name={visible ? meta.icon : exists ? 'lock-closed' : 'trash-outline'}
          size={20}
          color={visible ? colors.primary : colors.private}
        />
      </View>
      <View style={styles.texts}>
        {visible ? (
          <>
            <Text variant="caption" weight="semibold" tone={tone} style={styles.kind}>
              {kind}
            </Text>
            <Text variant="subhead" weight="semibold" tone={tone} numberOfLines={2}>
              {title}
            </Text>
            {when ? (
              <Text variant="footnote" tone={tone} testID="chat-attachment-when">
                {when}
              </Text>
            ) : null}
          </>
        ) : (
          <Text variant="subhead" weight="semibold" tone={tone}>
            {exists ? t('chat.attachment.privateTitle') : t('chat.attachment.deletedTitle')}
          </Text>
        )}
      </View>
      {visible ? <Icon name="chevron-forward" size={18} color={ink} style={styles.kind} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', minHeight: 56, overflow: 'hidden' },
  veil: { opacity: 0.14 },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, minWidth: 0 },
  kind: { opacity: 0.8 },
});
