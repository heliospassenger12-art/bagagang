import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { useRows } from '@/data/db';
import { displayName, type TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { unreadCount } from '@/domain/chat';
import type { ChatMessage, ID } from '@/domain/types';
import { TripCallButton } from '@/features/calls';
import { errorMessage } from '@/features/common/errorMessage';
import { CurrentUserChip } from '@/features/trip';
import { t, tn } from '@/i18n';
import {
  deleteMessage,
  flushPendingMessages,
  markTripRead,
  sendMediaMessage,
  sendTextMessage,
  setSimulatedOffline,
  toggleMessageReaction,
} from '@/services/chat';
import { haptics } from '@/services/haptics';
import { blockUser, canReportInTrip, REPORT_REASONS, reportMessage, unblockUser, type ReportReason } from '@/services/moderation';
import { captureWithCamera, deleteImportedMedia, pickFromLibrary } from '@/services/media';
import {
  ActionSheet,
  Button,
  confirm,
  EmptyState,
  Icon,
  IconButton,
  Screen,
  ScreenHeader,
  Sheet,
  SwitchRow,
  Text,
  useSafeInsets,
  useTheme,
  useToast,
  type IconName,
  type TextFieldRef,
} from '@/ui';

import { BlockedMessage } from './BlockedMessage';
import { buildChatRows, quoteSnippet, readersOf, receiptState, type ChatRow, type ReceiptState } from './chatModel';
import { Composer } from './Composer';
import { copyText } from './copyText';
import { DaySeparator } from './DaySeparator';
import { MediaViewer } from './MediaViewer';
import { MessageActionsSheet } from './MessageActionsSheet';
import { MessageBubble } from './MessageBubble';
import { SystemMessage } from './SystemMessage';

const RECEIPT_ICON: Record<ReceiptState, IconName> = {
  pending: 'time-outline',
  sent: 'checkmark',
  read: 'checkmark-done',
};

// Marges des bulles (voir MessageBubble) : elles servent à calculer la largeur maximale d'une vignette.
const ROW_PADDING = 12;
const AVATAR_COLUMN = 36;

/**
 * Le fil de discussion du voyage, façon messagerie : liste « inversée » (les
 * derniers messages en bas), barre de saisie collée au clavier, réactions,
 * réponses, photos et vidéos. Toutes les écritures passent par
 * `src/services/chat.ts` avec l'identité affichée (`me.id`).
 */
export function ChatThread({ tripId, trip, me, members, usersById }: TripContext) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const toast = useToast();
  const insets = useSafeInsets();
  const { width: windowWidth } = useWindowDimensions();
  const offline = useSession((state) => state.simulateOffline);
  // Personnes que l'identité affichée a bloquées : leurs messages sont masqués (sur ce téléphone).
  const blockedIds = useSession((state) => state.blockedByUser[me.id]);
  const blocked = useMemo(() => new Set(blockedIds ?? []), [blockedIds]);
  const canReport = canReportInTrip(tripId, me.id);

  // Un message encore « en attente » n'a pas quitté le téléphone de son auteur : les autres ne le voient pas.
  const messages = useRows(
    'messages',
    (message) => message.tripId === tripId && (message.status === 'sent' || message.senderId === me.id),
    [tripId, me.id],
  );
  const byId = useMemo(() => new Map(messages.map((message) => [message.id, message])), [messages]);
  const rows = useMemo(() => buildChatRows(messages), [messages]);
  const unread = useMemo(() => unreadCount(messages, me.id), [messages, me.id]);

  const [draft, setDraft] = useState('');
  const [replyToId, setReplyToId] = useState<ID | null>(null);
  const [importing, setImporting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [actionsId, setActionsId] = useState<ID | null>(null);
  const [viewerId, setViewerId] = useState<ID | null>(null);
  const [reportId, setReportId] = useState<ID | null>(null);

  const listRef = useRef<FlatList<ChatRow>>(null);
  const inputRef = useRef<TextFieldRef>(null);
  // Nombre de messages partis au retour du « réseau » : annoncé une fois le menu refermé.
  const flushed = useRef(0);

  // Ces éléments sont relus à chaque affichage : si le message disparaît
  // (supprimé entre-temps), la réponse, le menu ou la visionneuse se referment d'eux-mêmes.
  const replyTo = replyToId ? (byId.get(replyToId) ?? null) : null;
  const actionsMessage = actionsId ? (byId.get(actionsId) ?? null) : null;
  const viewerMessage = viewerId ? (byId.get(viewerId) ?? null) : null;

  const nameOf = useCallback(
    (userId: ID) => displayName(usersById[userId], me.id, t('common.you')),
    [usersById, me.id],
  );

  // --- Accusés de lecture et envoi différé ---------------------------------

  // À l'ouverture de l'onglet, puis à chaque nouveau message reçu pendant qu'il est affiché.
  useFocusEffect(
    useCallback(() => {
      if (unread > 0) markTripRead(tripId, me.id).catch(() => undefined);
    }, [tripId, me.id, unread]),
  );

  // À l'ouverture de l'onglet, on retente d'envoyer ce qui était resté en attente.
  useFocusEffect(
    useCallback(() => {
      flushPendingMessages(tripId).catch(() => undefined);
    }, [tripId]),
  );

  // --- Actions --------------------------------------------------------------

  const scrollToLatest = useCallback(() => {
    // Liste inversée : la position 0 est le bas, là où arrivent les nouveaux messages.
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  const showError = useCallback(
    (error: unknown) => {
      toast.show(errorMessage(error, { forbidden: t('chat.errors.notMember'), invalid: t('chat.errors.send') }), {
        tone: 'danger',
      });
    },
    [toast],
  );

  const send = async () => {
    const text = draft.trim();
    if (text === '') return;
    const replyId = replyTo?.id ?? null;
    // On vide le champ tout de suite (le message apparaît aussitôt « en attente ») ; on le rend en cas d'échec.
    setDraft('');
    setReplyToId(null);
    haptics.light();
    try {
      await sendTextMessage(tripId, me.id, text, { replyToId: replyId });
      scrollToLatest();
    } catch (error) {
      setDraft((current) => (current === '' ? text : current));
      showError(error);
    }
  };

  const importMedia = async (source: 'library' | 'camera') => {
    const caption = draft.trim();
    const replyId = replyTo?.id ?? null;
    setImporting(true);
    try {
      // IMPORTANT : aucun `await` avant d'ouvrir le sélecteur, sinon un navigateur refuse de l'afficher.
      const result = await (source === 'library'
        ? pickFromLibrary({ limit: 5, folder: 'chat' })
        : captureWithCamera({ folder: 'chat' }));
      if (result.status === 'cancelled') return;
      if (result.status === 'denied') {
        toast.show(t('chat.attach.denied'), { tone: 'danger' });
        return;
      }
      if (result.status === 'unavailable') {
        toast.show(t(source === 'camera' ? 'chat.attach.cameraUnavailable' : 'common.notAvailableOnWeb'));
        return;
      }
      if (result.status === 'error' || result.items.length === 0) {
        toast.show(t('chat.attach.failed'), { tone: 'danger' });
        return;
      }
      // Un message par média ; la légende et la réponse accompagnent le premier.
      let sent = 0;
      try {
        for (const item of result.items) {
          await sendMediaMessage(
            tripId,
            me.id,
            {
              kind: item.kind,
              file: item.file,
              thumbnailFile: item.thumbnailFile,
              width: item.width,
              height: item.height,
              durationMs: item.durationMs,
            },
            sent === 0 ? { text: caption, replyToId: replyId } : {},
          );
          sent += 1;
        }
      } catch (error) {
        // Les médias copiés mais jamais envoyés ne doivent pas rester sur le téléphone.
        await Promise.all(result.items.slice(sent).map((item) => deleteImportedMedia(item)));
        showError(error);
      }
      if (sent > 0) {
        if (caption) setDraft((current) => (current.trim() === caption ? '' : current));
        setReplyToId(null);
        haptics.light();
        scrollToLatest();
      }
    } catch {
      toast.show(t('chat.attach.failed'), { tone: 'danger' });
    } finally {
      setImporting(false);
    }
  };

  const toggleReaction = useCallback(
    (message: ChatMessage, emoji: string, options?: { liked?: boolean }) => {
      // Double tap « J'aime » : vibration légère, bien sentie ; pastille touchée : simple clic.
      if (options?.liked) haptics.light();
      else haptics.selection();
      toggleMessageReaction(message.id, emoji, me.id).catch((error: unknown) => {
        toast.show(errorMessage(error, { forbidden: t('chat.errors.notMember') }), { tone: 'danger' });
      });
    },
    [me.id, toast],
  );

  const openActions = useCallback((message: ChatMessage) => {
    haptics.medium();
    setActionsId(message.id);
    setActionsOpen(true);
  }, []);

  const openMedia = useCallback((message: ChatMessage) => setViewerId(message.id), []);

  const startReply = (message: ChatMessage) => {
    setReplyToId(message.id);
    inputRef.current?.focus();
  };

  const copy = async (message: ChatMessage) => {
    const ok = await copyText(message.text.trim());
    toast.show(t(ok ? 'chat.actions.copied' : 'chat.actions.copyFailed'), ok ? { tone: 'success' } : { tone: 'danger' });
  };

  const remove = async (message: ChatMessage) => {
    const ok = await confirm({
      title: t('chat.actions.deleteTitle'),
      message: t('chat.actions.deleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteMessage(message.id, me.id);
      toast.show(t('chat.actions.deleted'));
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('chat.actions.deleteForbidden') }), { tone: 'danger' });
    }
  };

  // --- Signaler, bloquer -----------------------------------------------------

  const block = async (message: ChatMessage) => {
    const name = nameOf(message.senderId);
    const ok = await confirm({
      title: t('chat.moderation.blockTitle', { name }),
      message: t('chat.moderation.blockMessage', { name }),
      confirmLabel: t('chat.moderation.blockConfirm'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await blockUser(me.id, message.senderId);
      toast.show(t('chat.moderation.blocked', { name }));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const unblock = useCallback(
    async (message: ChatMessage) => {
      const name = nameOf(message.senderId);
      const ok = await confirm({
        title: t('chat.moderation.unblockTitle', { name }),
        message: t('chat.moderation.unblockMessage'),
        confirmLabel: t('chat.moderation.unblockConfirm'),
      });
      if (!ok) return;
      await unblockUser(me.id, message.senderId);
      toast.show(t('chat.moderation.unblocked', { name }));
    },
    [me.id, nameOf, toast],
  );

  const report = async (messageId: ID, reason: ReportReason) => {
    const message = byId.get(messageId);
    if (!message) return;
    try {
      const result = await reportMessage(messageId, me.id, reason);
      toast.show(t(result === 'sent' ? 'chat.moderation.reported' : 'chat.moderation.reportQueued'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('chat.moderation.reportForbidden') }), { tone: 'danger' });
      return;
    }
    // Après un signalement, on propose aussi de ne plus voir ses messages.
    if (!blocked.has(message.senderId)) await block(message);
  };

  const toggleOffline = async (value: boolean) => {
    haptics.selection();
    try {
      flushed.current += await setSimulatedOffline(value);
    } catch {
      // Le réglage est purement local : rien à signaler.
    }
  };

  const announceFlushed = () => {
    const count = flushed.current;
    flushed.current = 0;
    if (count > 0) toast.show(tn('chat.flushed', count), { tone: 'success' });
  };

  // --- Affichage ------------------------------------------------------------

  // Une vignette occupe au plus 70 % de l'écran, sans jamais dépasser la bulle qui la contient.
  const usableWidth = Math.min(windowWidth, 600);
  const maxMediaWidth = Math.floor(
    Math.min(usableWidth * 0.7, (usableWidth - ROW_PADDING * 2 - AVATAR_COLUMN) * 0.82 - 12),
  );

  const renderRow = useCallback(
    ({ item }: { item: ChatRow }) => {
      if (item.type === 'day') return <DaySeparator day={item.day} />;
      const { message } = item;
      if (message.kind === 'system') return <SystemMessage text={message.text} />;
      if (blocked.has(message.senderId)) {
        return <BlockedMessage message={message} senderName={nameOf(message.senderId)} onPress={(m) => void unblock(m)} />;
      }
      const quoted = message.replyToId ? (byId.get(message.replyToId) ?? null) : undefined;
      return (
        <MessageBubble
          message={message}
          mine={message.senderId === me.id}
          grouped={item.grouped}
          sender={usersById[message.senderId]}
          senderName={nameOf(message.senderId)}
          receipt={receiptState(message, trip.memberIds)}
          quoted={quoted}
          quotedAuthorName={quoted ? nameOf(quoted.senderId) : ''}
          quotedHidden={!!quoted && blocked.has(quoted.senderId)}
          currentUserId={me.id}
          trip={trip}
          maxMediaWidth={maxMediaWidth}
          onLongPress={openActions}
          onToggleReaction={toggleReaction}
          onOpenMedia={openMedia}
        />
      );
    },
    [byId, me.id, usersById, nameOf, trip, maxMediaWidth, openActions, toggleReaction, openMedia, blocked, unblock],
  );

  // Ligne « Lu par… » du menu d'un de mes messages.
  const actionsMine = actionsMessage?.senderId === me.id;
  const actionsReceipt = actionsMessage ? receiptState(actionsMessage, trip.memberIds) : 'sent';
  let receiptLine: string | null = null;
  if (actionsMessage && actionsMine) {
    const readers = readersOf(actionsMessage, trip.memberIds).map((id) => usersById[id]?.name ?? '?');
    if (actionsReceipt === 'pending') receiptLine = t('chat.actions.pending');
    else if (readers.length === 0) receiptLine = t('chat.actions.notReadYet');
    else receiptLine = t('chat.actions.readBy', { names: readers.join(', ') });
  }

  const reply = replyTo
    ? {
        title:
          replyTo.senderId === me.id
            ? t('chat.composer.replyingToYou')
            : t('chat.composer.replyingTo', { name: nameOf(replyTo.senderId) }),
        snippet: quoteSnippet(replyTo),
      }
    : null;

  return (
    <Screen edges={['top']} padded={false} testID="chat-screen">
      {/*
        Le clavier pousse tout l'écran vers le haut pour que la barre de saisie reste visible.
        `keyboardVerticalOffset` = la marge de l'encoche, déjà réservée au-dessus de ce bloc par `Screen`.
      */}
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={insets.top} style={styles.flex}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ScreenHeader
            title={trip.name}
            subtitle={tn('chat.participants', members.length)}
            right={
              <>
                <TripCallButton viewer={me} members={members} />
                <IconButton
                  icon="ellipsis-horizontal"
                  onPress={() => setMenuOpen(true)}
                  accessibilityLabel={t('chat.menu.open')}
                  testID="chat-menu"
                />
                <CurrentUserChip />
              </>
            }
          />
        </View>

        {offline ? (
          <View
            style={[styles.banner, { backgroundColor: colors.warningSoft, gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }]}
            accessibilityRole="alert"
            testID="chat-offline-banner">
            <Icon name="cloud-offline-outline" size={18} tone="warning" />
            <Text variant="footnote" style={styles.bannerText}>
              {t('chat.offlineBanner')}
            </Text>
          </View>
        ) : null}

        {rows.length === 0 ? (
          <View style={styles.empty}>
            <EmptyState
              icon="chatbubbles-outline"
              title={t('chat.empty.title')}
              message={t('chat.empty.message')}
              testID="chat-empty"
            />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={rows}
            inverted
            keyExtractor={(row) => row.key}
            renderItem={renderRow}
            style={styles.flex}
            contentContainerStyle={{ paddingVertical: spacing.sm }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
            initialNumToRender={20}
            windowSize={11}
            testID="chat-list"
          />
        )}

        <Composer
          value={draft}
          onChangeText={setDraft}
          onSend={send}
          onAttach={() => setAttachOpen(true)}
          onVoice={() => toast.show(t('chat.composer.voiceSoon'), { icon: 'mic-outline' })}
          importing={importing}
          reply={reply}
          onCancelReply={() => setReplyToId(null)}
          inputRef={inputRef}
        />
      </KeyboardAvoidingView>

      {/* Feuilles et visionneuse : toujours montées, on ne pilote que leur visibilité. */}
      <Sheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onClosed={announceFlushed}
        title={t('chat.menu.title')}
        footer={<Button title={t('chat.menu.done')} onPress={() => setMenuOpen(false)} fullWidth testID="chat-menu-done" />}
        testID="chat-menu-sheet">
        <SwitchRow
          label={t('chat.menu.offline')}
          description={t('chat.menu.offlineDescription')}
          icon="cloud-offline-outline"
          value={offline}
          onValueChange={toggleOffline}
          testID="chat-offline-switch"
        />
      </Sheet>

      <ActionSheet
        visible={attachOpen}
        onClose={() => setAttachOpen(false)}
        title={draft.trim() ? t('chat.attach.titleWithCaption') : t('chat.attach.title')}
        actions={[
          { key: 'library', label: t('chat.attach.library'), icon: 'images-outline', onPress: () => void importMedia('library') },
          { key: 'camera', label: t('chat.attach.camera'), icon: 'camera-outline', onPress: () => void importMedia('camera') },
        ]}
      />

      <MessageActionsSheet
        visible={actionsOpen && !!actionsMessage}
        message={actionsMessage}
        mine={actionsMine}
        currentUserId={me.id}
        receiptLine={receiptLine}
        receiptIcon={RECEIPT_ICON[actionsReceipt]}
        onClose={() => setActionsOpen(false)}
        onReact={toggleReaction}
        onReply={startReply}
        onCopy={(message) => void copy(message)}
        onDelete={(message) => void remove(message)}
        canReport={canReport}
        authorName={actionsMessage ? nameOf(actionsMessage.senderId) : ''}
        onReport={(message) => setReportId(message.id)}
        onBlock={(message) => void block(message)}
      />

      <ActionSheet
        visible={reportId !== null}
        onClose={() => setReportId(null)}
        title={t('chat.moderation.reportTitle')}
        actions={REPORT_REASONS.map((reason) => ({
          key: reason,
          label: t(`chat.moderation.reasons.${reason}`),
          icon: 'flag-outline' as const,
          onPress: () => {
            if (reportId) void report(reportId, reason);
          },
        }))}
      />

      <MediaViewer
        message={viewerMessage}
        senderName={viewerMessage ? nameOf(viewerMessage.senderId) : ''}
        mine={viewerMessage?.senderId === me.id}
        onClose={() => setViewerId(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  banner: { flexDirection: 'row', alignItems: 'center' },
  bannerText: { flex: 1 },
  empty: { flex: 1, justifyContent: 'center', overflow: 'hidden' },
});
