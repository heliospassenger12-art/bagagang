import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { canManage, canView } from '@/domain/permissions';
import type { PostcardImageKind } from '@/domain/postcardDelivery';
import { cardSize, normalizeDesign, postcardPhotoAuthors, type PostcardSide } from '@/domain/postcards';
import type { Postcard, PostcardSend } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { ItemUnavailable } from '@/features/planning/ItemUnavailable';
import { goBackOr } from '@/features/planning/planDisplay';
import { Notice } from '@/features/share/Notice';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { savePostcardToPhotos, sharePostcardImage } from '@/services/postcardDelivery';
import { deletePostcard, duplicatePostcard, removePostcardSend, setPostcardShare } from '@/services/postcards';
import {
  ActionSheet,
  Avatar,
  Button,
  Card,
  Divider,
  Icon,
  ListRow,
  Screen,
  ScreenHeader,
  SectionHeader,
  Text,
  VisibilityControl,
  confirm,
  useTheme,
  useToast,
} from '@/ui';

import { fileLabels, type SendLine } from './delivery/deliveryLabels';
import { LogSendSheet, type LogSendDraft } from './delivery/LogSendSheet';
import { PrintSheet } from './delivery/PrintSheet';
import { SendHistory } from './delivery/SendHistory';
import { SendMessageSheet } from './delivery/SendMessageSheet';
import { usePostcardRenders } from './delivery/usePostcardRenders';
import { editPostcardPath, postcardPath, postcardsPath } from './postcardContext';
import { PostcardCaptureStage, type PostcardCaptureHandle } from './render/PostcardCaptureStage';
import { PostcardView } from './render/PostcardView';

/**
 * Fiche d'une carte postale : on la regarde en grand, on la retourne, et son auteur peut la faire
 * sortir de l'app (message, partage, impression, Photos). Une personne avec qui la carte est
 * partagée peut seulement la regarder ; les autres voient « carte introuvable ».
 */
export default function PostcardDetailScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ postcardId?: string | string[] }>();
  const postcardId = Array.isArray(params.postcardId) ? params.postcardId[0] : params.postcardId;
  const postcard = useRow('postcards', postcardId);
  if (!ctx) return <TripUnavailable />;

  const back = () => goBackOr(postcardsPath(ctx.tripId));
  // Carte d'un autre voyage, supprimée ou non partagée avec l'identité affichée : même réponse.
  if (!postcard || postcard.tripId !== ctx.tripId || !canView(postcard, ctx.me.id, ctx.trip)) {
    return (
      <ItemUnavailable
        headerTitle={t('postcards.title')}
        title={t('postcards.unavailable.title')}
        message={t('postcards.unavailable.message')}
        backLabel={t('postcards.unavailable.back')}
        onBack={back}
        testID="postcard-unavailable"
      />
    );
  }
  // `key` : en changeant de carte ou d'identité, feuilles et saisies repartent de zéro.
  return <PostcardDetail key={`${postcard.id}-${ctx.me.id}`} ctx={ctx} postcard={postcard} onBack={back} />;
}

/** Hauteur maximale de la carte à l'écran (une carte en portrait ne doit pas tout occuper). */
const MAX_CARD_HEIGHT = 430;

/**
 * Site : ni Messages ni photothèque accessibles, mais la feuille de partage du téléphone les propose. Un seul bouton
 * envoie donc la carte.
 */
const onSite = Platform.OS === 'web';

type Panel = 'message' | 'share' | 'print' | null;

function PostcardDetail({ ctx, postcard, onBack }: { ctx: TripContext; postcard: Postcard; onBack: () => void }) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const focused = useIsFocused();
  const mine = canManage(postcard, me.id);
  const owner = usersById[postcard.ownerId];
  // Le dessin enregistré est toujours remis d'aplomb avant d'être dessiné (vieille carte, champ manquant).
  const design = useMemo(() => normalizeDesign(postcard.design), [postcard.design]);
  // Scène invisible où la carte est dessinée en grand ; le hook s'en sert pour fabriquer les images.
  const stageRef = useRef<PostcardCaptureHandle | null>(null);
  const renders = usePostcardRenders(postcard, design, me.id, mine && focused, stageRef);

  const [side, setSide] = useState<PostcardSide>('front');
  const [boxWidth, setBoxWidth] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [logDraft, setLogDraft] = useState<LogSendDraft | null>(null);
  const [busy, setBusy] = useState<'share' | 'photos' | 'duplicate' | 'delete' | null>(null);
  // Suite à donner une fois la feuille en cours complètement refermée (iOS n'en ouvre pas deux à la fois).
  const afterClose = useRef<(() => void) | null>(null);
  // Prénom saisi dans « Envoyer par message », repris si l'on passe finalement par le partage.
  const shareName = useRef('');

  const runAfterClose = () => {
    const run = afterClose.current;
    afterClose.current = null;
    run?.();
  };

  const shape = cardSize(design.orientation, 100);
  const width = boxWidth > 0 ? Math.min(boxWidth, (MAX_CARD_HEIGHT * shape.width) / shape.height) : 0;
  const consentNames = postcardPhotoAuthors(design)
    .filter((id) => id !== me.id)
    .map((id) => usersById[id]?.name)
    .filter((name): name is string => !!name);

  const flip = () => {
    haptics.selection();
    setSide((current) => (current === 'front' ? 'back' : 'front'));
  };

  /** Les images se fabriquent encore : on le dit et on n'ouvre rien. */
  const stillPreparing = () => {
    if (renders.status !== 'preparing') return false;
    toast.show(t('postcards.images.wait'));
    return true;
  };
  const imagesMissing = () => toast.show(t('postcards.images.notReadyShort'), { icon: 'warning-outline' });

  const share = async (image: PostcardImageKind) => {
    if (busy || stillPreparing()) return;
    setBusy('share');
    try {
      const drawnUri = renders.drawn?.[image] ?? (image === 'both' ? await renders.captureCombined() : null);
      const outcome = await sharePostcardImage(postcard.id, { image, drawnUri, labels: fileLabels(), dialogTitle: postcard.title }, me.id);
      if (outcome.status === 'shared') {
        // Le téléphone ne dit pas si la carte est partie : on propose de le noter.
        setLogDraft({ name: shareName.current, channel: 'share', afterShare: true });
        shareName.current = '';
      } else if (outcome.status === 'downloaded') toast.show(t('postcards.shareOut.downloaded'), { tone: 'success' });
      else if (outcome.status === 'no-image') imagesMissing();
      else if (outcome.status === 'unavailable') toast.show(t('postcards.shareOut.unavailable'), { icon: 'warning-outline' });
      else toast.show(t('postcards.shareOut.error'), { tone: 'danger' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  const saveToPhotos = async () => {
    if (busy || stillPreparing()) return;
    setBusy('photos');
    try {
      const outcome = await savePostcardToPhotos(postcard.id, me.id);
      if (outcome.status === 'saved') {
        haptics.success();
        if (outcome.failed > 0) toast.show(t('postcards.photosOut.partly'), { icon: 'warning-outline' });
        else toast.show(t('postcards.photosOut.saved'), { tone: 'success' });
      } else if (outcome.status === 'no-image') imagesMissing();
      else if (outcome.status === 'denied') toast.show(t('postcards.photosOut.denied'), { icon: 'warning-outline' });
      else if (outcome.status === 'unavailable') toast.show(t('postcards.photosOut.unavailable'), { icon: 'warning-outline' });
      else toast.show(t('postcards.photosOut.error'), { tone: 'danger' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  const duplicate = async () => {
    if (busy) return;
    setBusy('duplicate');
    try {
      const copy = await duplicatePostcard(postcard.id, me.id, { title: t('postcards.context.copyTitle', { title: postcard.title }) });
      toast.show(t('postcards.detail.duplicated'), { tone: 'success' });
      // On arrive sur la copie : c'est elle que l'on va adapter pour un autre destinataire.
      router.replace(postcardPath(tripId, copy.id));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
      setBusy(null);
    }
  };

  const remove = async () => {
    if (busy) return;
    const ok = await confirm({
      title: t('postcards.list.deleteTitle'),
      message: t('postcards.list.deleteMessage', { title: postcard.title }),
      confirmLabel: t('postcards.list.delete'),
      destructive: true,
    });
    if (!ok) return;
    setBusy('delete');
    try {
      await deletePostcard(postcard.id, me.id);
      toast.show(t('postcards.list.deleted'));
      onBack();
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
      setBusy(null);
    }
  };

  const removeSend = async (send: PostcardSend, line: SendLine) => {
    const ok = await confirm({
      title: t('postcards.history.removeTitle'),
      message: t('postcards.history.removeMessage', { line: line.full }),
      confirmLabel: t('postcards.history.removeConfirm'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await removePostcardSend(postcard.id, send.id, me.id);
      toast.show(t('postcards.history.removed'));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const openShare = () => {
    shareName.current = '';
    setPanel('share');
  };

  return (
    <Screen
      padded={false}
      header={<ScreenHeader look="cards" title={postcard.title} subtitle={trip.name} back={onBack} right={<CurrentUserChip />} />}
      testID="postcard-detail">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl, gap: spacing.md }}>
        {/* Privé / partagé : toujours visible ; seul l'auteur peut le changer (revérifié par le service). */}
        <View style={[styles.meta, { gap: spacing.sm }]}>
          <VisibilityControl
            value={{ visibility: postcard.visibility, sharedWith: postcard.sharedWith }}
            onChange={mine ? (next) => setPostcardShare(postcard.id, next, me.id).then(() => undefined) : undefined}
            members={members}
            ownerId={postcard.ownerId}
            currentUserId={me.id}
            ownerName={owner?.name}
            describeError={errorMessage}
            long
            testID="postcard-detail-visibility"
          />
          <View style={[styles.author, { gap: spacing.xs }]} testID="postcard-detail-author">
            {!mine && owner ? <Avatar name={owner.name} color={owner.color} avatar={owner.avatar} size={24} /> : null}
            <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.shrink}>
              {mine ? t('postcards.detail.byMe') : t('postcards.detail.by', { name: owner?.name ?? '' })}
            </Text>
          </View>
        </View>

        {/* La carte en grand : la toucher la retourne, comme une vraie. */}
        <View style={styles.stage} onLayout={(event) => setBoxWidth(event.nativeEvent.layout.width)}>
          {width > 0 ? (
            <Pressable
              onPress={flip}
              accessibilityRole="button"
              accessibilityLabel={t(side === 'front' ? 'postcards.detail.flipToBack' : 'postcards.detail.flipToFront', { title: postcard.title })}
              testID="postcard-detail-flip">
              <PostcardView design={design} width={width} side={side} testID="postcard-detail-card" />
            </Pressable>
          ) : null}
        </View>
        <View style={[styles.hint, { gap: spacing.xs }]}>
          <Icon name="sync-outline" size={16} tone="secondary" />
          <Text variant="footnote" tone="secondary" testID="postcard-detail-side">
            {t(side === 'front' ? 'postcards.detail.flipHintFront' : 'postcards.detail.flipHintBack')}
          </Text>
        </View>

        {mine ? (
          <>
            <SectionHeader title={t('postcards.detail.sendSection')} style={{ marginTop: spacing.sm }} />

            {/* Site : les images se dessinent en un instant, le bouton attend tout seul. On ne parle que d'un échec. */}
            {onSite && renders.status !== 'failed' ? null : (
              <View style={[styles.status, { gap: spacing.sm }]} testID={`postcard-images-${renders.status}`}>
                {renders.status === 'preparing' ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Icon
                    name={renders.status === 'ready' ? 'checkmark-circle' : 'warning-outline'}
                    size={18}
                    tone={renders.status === 'ready' ? 'success' : 'warning'}
                  />
                )}
                <Text variant="footnote" tone="secondary" style={styles.grow}>
                  {t(
                    renders.status === 'ready'
                      ? 'postcards.images.ready'
                      : renders.status === 'failed'
                        ? renders.fontsMissing
                          ? 'postcards.images.fontsMissing'
                          : 'postcards.images.failed'
                        : 'postcards.images.preparing',
                  )}
                </Text>
                {renders.status !== 'preparing' ? (
                  <Button title={t('postcards.images.retry')} variant="ghost" size="sm" onPress={renders.retry} testID="postcard-images-retry" />
                ) : null}
              </View>
            )}

            {consentNames.length > 0 ? (
              <Notice
                icon="hand-left-outline"
                tone="warning"
                lines={[t(consentNames.length > 1 ? 'postcards.editor.consentMany' : 'postcards.editor.consent', { names: consentNames.join(', ') })]}
                testID="postcard-detail-consent"
              />
            ) : null}

            {onSite ? (
              <Button
                title={t('postcards.detail.send')}
                icon="share-outline"
                size="lg"
                onPress={() => void share('both')}
                loading={busy === 'share' || renders.status === 'preparing'}
                fullWidth
                testID="postcard-action-send"
              />
            ) : (
              <Button
                title={t('postcards.detail.message')}
                icon="chatbubble-ellipses-outline"
                size="lg"
                onPress={() => setPanel('message')}
                fullWidth
                testID="postcard-action-message"
              />
            )}
            <Text variant="footnote" tone="secondary" align="center">
              {t(onSite ? 'postcards.detail.sendHint' : 'postcards.detail.messageHint')}
            </Text>

            <Card padding="none">
              <ListRow
                title={t(onSite ? 'postcards.detail.oneSide' : 'postcards.detail.share')}
                subtitle={t(onSite ? 'postcards.detail.oneSideHint' : 'postcards.detail.shareHint')}
                left={<Icon name="share-outline" tone="secondary" />}
                onPress={openShare}
                disabled={busy === 'share'}
                chevron
                testID="postcard-action-share"
              />
              <Divider inset={54} />
              <ListRow
                title={t('postcards.detail.print')}
                subtitle={t('postcards.detail.printHint')}
                left={<Icon name="print-outline" tone="secondary" />}
                onPress={() => setPanel('print')}
                chevron
                testID="postcard-action-print"
              />
              {onSite ? null : (
                <>
                  <Divider inset={54} />
                  <ListRow
                    title={t('postcards.detail.photos')}
                    subtitle={t('postcards.detail.photosHint')}
                    left={<Icon name="images-outline" tone="secondary" />}
                    right={busy === 'photos' ? <ActivityIndicator size="small" color={colors.primary} /> : undefined}
                    onPress={() => void saveToPhotos()}
                    disabled={busy === 'photos'}
                    testID="postcard-action-photos"
                  />
                </>
              )}
            </Card>

            <SectionHeader
              title={t('postcards.history.title')}
              actionLabel={t('postcards.history.log')}
              onAction={() => setLogDraft({ name: '', channel: 'message', afterShare: false })}
              style={{ marginTop: spacing.sm }}
            />
            <SendHistory sends={postcard.sends} onRemove={(send, line) => void removeSend(send, line)} />

            <SectionHeader title={t('postcards.detail.manageSection')} style={{ marginTop: spacing.sm }} />
            <Card padding="none">
              <ListRow
                title={t('postcards.detail.edit')}
                subtitle={t('postcards.detail.editHint')}
                left={<Icon name="create-outline" tone="secondary" />}
                onPress={() => router.push(editPostcardPath(tripId, postcard.id))}
                chevron
                testID="postcard-action-edit"
              />
              <Divider inset={54} />
              <ListRow
                title={t('postcards.detail.duplicate')}
                subtitle={t('postcards.detail.duplicateHint')}
                left={<Icon name="copy-outline" tone="secondary" />}
                onPress={() => void duplicate()}
                disabled={busy === 'duplicate'}
                testID="postcard-action-duplicate"
              />
              <Divider inset={54} />
              <ListRow
                title={t('postcards.detail.delete')}
                left={<Icon name="trash-outline" tone="danger" />}
                onPress={() => void remove()}
                disabled={busy === 'delete'}
                destructive
                testID="postcard-action-delete"
              />
            </Card>

            <Notice
              icon="information-circle-outline"
              lines={[t('postcards.detail.ownerRule'), t('postcards.detail.outsideRule')]}
              testID="postcard-detail-owner-rule"
            />
          </>
        ) : (
          <>
            <Notice
              icon="eye-outline"
              title={t('postcards.detail.readOnlyTitle')}
              lines={[t('postcards.detail.readOnly', { name: owner?.name ?? '' })]}
              testID="postcard-detail-readonly"
            />
            {consentNames.length > 0 ? (
              <Notice icon="hand-left-outline" tone="warning" lines={[t('postcards.list.photoOf', { names: consentNames.join(', ') })]} />
            ) : null}
          </>
        )}
      </ScrollView>

      {mine ? (
        <>
          {/* Scène invisible où la carte est dessinée en grand pour fabriquer ses images finales. */}
          {focused ? <PostcardCaptureStage ref={stageRef} design={design} /> : null}

          <SendMessageSheet
            visible={panel === 'message'}
            onClose={() => setPanel(null)}
            onClosed={runAfterClose}
            postcard={postcard}
            trip={trip}
            actorId={me.id}
            renders={renders}
            onUseShare={(name) => {
              // On referme d'abord cette feuille ; le choix de l'image à partager s'ouvre ensuite.
              afterClose.current = () => {
                shareName.current = name;
                setPanel('share');
              };
              setPanel(null);
            }}
          />
          <ActionSheet
            visible={panel === 'share'}
            onClose={() => setPanel(null)}
            title={t('postcards.shareOut.title')}
            actions={[
              ...(onSite ? [] : [{ key: 'both', label: t('postcards.shareOut.both'), icon: 'albums-outline' as const, onPress: () => void share('both') }]),
              { key: 'front', label: t('postcards.shareOut.front'), icon: 'image-outline', onPress: () => void share('front') },
              { key: 'back', label: t('postcards.shareOut.back'), icon: 'mail-outline', onPress: () => void share('back') },
            ]}
          />
          <PrintSheet
            visible={panel === 'print'}
            onClose={() => setPanel(null)}
            postcard={postcard}
            design={design}
            actorId={me.id}
            renders={renders}
          />
          <LogSendSheet
            draft={logDraft}
            onClose={() => setLogDraft(null)}
            onLogged={() => {
              setLogDraft(null);
              toast.show(t('postcards.history.logged'), { tone: 'success' });
            }}
            postcard={postcard}
            actorId={me.id}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  author: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  shrink: { flexShrink: 1 },
  grow: { flex: 1 },
  stage: { alignItems: 'center', paddingVertical: 8 },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
});
