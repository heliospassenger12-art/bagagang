import { useState } from 'react';
import { Platform, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { buildCaption, buildHashtags, getSocialFormat, MAX_CAROUSEL, type SocialFormatId } from '@/domain/social';
import type { Album, ID, Trip, User } from '@/domain/types';
import { CurrentUserChip } from '@/features/trip';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { copyCaption, isInstagramStoriesDirectShareAvailable } from '@/services/share';
import { Button, Card, Divider, Screen, ScreenHeader, SectionHeader, Text, useTheme, useToast } from '@/ui';

import { CaptionEditor } from './CaptionEditor';
import { CAPTION_MAX_LENGTH, toggleCaptionTag } from './captionTags';
import { CarouselHelpSheet } from './CarouselHelpSheet';
import { ConsentCard } from './ConsentCard';
import { FormatPicker } from './FormatPicker';
import { FormatPreview } from './FormatPreview';
import { MediaStrip } from './MediaStrip';
import { MultiShareCard } from './MultiShareCard';
import { Notice } from './Notice';
import { ShareFooter } from './ShareFooter';
import {
  canShareNow,
  consentKey,
  consentMediaIds,
  summarizeExcluded,
  type ShareSelection,
} from './shareSelection';
import { excludedLines, joinNames } from './shareText';
import { SoonRow } from './SoonRow';
import { SourceAlbumRow } from './SourceAlbumRow';
import { useShareFlow, type CarouselResult } from './useShareFlow';

export interface ShareComposerProps {
  trip: Trip;
  /** Identité affichée (« Je suis… »). */
  me: User;
  usersById: Record<ID, User>;
  /** Sélection déjà passée par les règles de diffusion (jamais vide ici). */
  selection: ShareSelection;
  /** Albums d'origine des médias gardés (donc visibles par l'identité affichée). */
  sources: readonly Album[];
  /** Retire des médias de la sélection. */
  onRemove: (ids: readonly ID[]) => void;
}

/**
 * Le compositeur de partage : médias choisis, format, légende, puis les
 * boutons du bas. Rien ne part, n'est copié ni enregistré sans un toucher sur
 * l'un de ces boutons.
 */
export function ShareComposer({ trip, me, usersById, selection, sources, onRemove }: ShareComposerProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const items = selection.shareable;

  // Le nom de l'album n'entre dans la légende que si tout vient du même album.
  const [albumName] = useState(() => (sources.length === 1 ? sources[0].name : undefined));
  const [tags] = useState(() => buildHashtags(trip, albumName));
  const [caption, setCaption] = useState(() => buildCaption({ trip, albumName }));
  const [formatId, setFormatId] = useState<SocialFormatId>('original');
  const [previewId, setPreviewId] = useState<ID | null>(null);
  const [help, setHelp] = useState<{ visible: boolean; result: CarouselResult | null }>({
    visible: false,
    result: null,
  });

  // Accord des auteurs : on mémorise POUR QUELS médias la case a été cochée.
  // Si la liste change, la case se décoche d'elle-même (voir `consentKey`).
  const [confirmedKey, setConfirmedKey] = useState<string | null>(null);
  const currentKey = consentKey(selection);
  const needsConsent = selection.needsConsentFrom.length > 0;
  const confirmed = needsConsent && confirmedKey === currentKey;
  const ready = canShareNow(selection, confirmedKey);
  const consentNames = joinNames(selection.needsConsentFrom.map((group) => usersById[group.authorId]?.name ?? '?'));

  const flow = useShareFlow({
    items,
    formatId,
    caption,
    ready,
    onCarouselSaved: (result) => setHelp({ visible: true, result }),
    onStepChange: setPreviewId,
  });
  const busy = flow.busy !== null;

  const preview = items.find((item) => item.id === previewId) ?? items[0];
  const format = getSocialFormat(formatId);
  const hasVideo = items.some((item) => item.kind === 'video');
  const excluded = summarizeExcluded(selection.excluded);
  const storyReady = isInstagramStoriesDirectShareAvailable();

  const toggleTag = (tag: string) => {
    const next = toggleCaptionTag(caption, tag);
    if (next.length > CAPTION_MAX_LENGTH) {
      toast.show(t('share.caption.tooLong'), { tone: 'danger' });
      return;
    }
    haptics.selection();
    setCaption(next);
  };

  const copy = async () => {
    const copied = await copyCaption(caption);
    if (copied) haptics.success();
    toast.show(t(copied ? 'share.caption.copied' : 'share.caption.copyFailed'), {
      tone: copied ? 'success' : 'danger',
    });
  };

  return (
    <Screen
      padded={false}
      header={<ScreenHeader title={t('share.title')} subtitle={t('share.subtitle')} back right={<CurrentUserChip />} />}
      footer={
        <ShareFooter
          ready={ready}
          consentNames={consentNames}
          busy={flow.busy}
          progress={flow.progress}
          total={items.length}
          step={flow.step}
          onShare={() => void flow.shareNext()}
          onSave={() => void flow.saveAll()}
        />
      }
      testID="share-screen">
      {/* Ce défilement remonte tout seul la légende au-dessus du clavier pendant la saisie. */}
      <KeyboardAwareScrollView
        bottomOffset={spacing.xl}
        keyboardShouldPersistTaps="handled"
        // Faire glisser l'écran range le clavier. Pas dans un navigateur : le moindre défilement
        // automatique y ferait perdre le curseur.
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : Platform.OS === 'android' ? 'on-drag' : 'none'}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          {sources.map((album) => (
            <SourceAlbumRow
              key={album.id}
              album={album}
              owner={album.ownerId === me.id ? undefined : usersById[album.ownerId]}
            />
          ))}
          {excluded.total > 0 ? (
            <Notice
              icon="lock-closed-outline"
              tone="private"
              title={tn('share.excluded.title', excluded.total)}
              lines={excludedLines(excluded)}
              testID="share-excluded"
            />
          ) : null}
          {selection.overLimit > 0 ? (
            <Notice
              icon="information-circle-outline"
              lines={[tn('share.selection.overLimit', selection.overLimit, { max: MAX_CAROUSEL })]}
              testID="share-over-limit"
            />
          ) : null}
        </View>

        <View style={{ paddingHorizontal: spacing.lg }}>
          <SectionHeader title={t('share.selection.title')} />
        </View>
        <MediaStrip
          items={items}
          previewId={preview.id}
          onPreview={setPreviewId}
          onRemove={(id) => onRemove([id])}
          usersById={usersById}
          meId={me.id}
          disabled={busy}
        />
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.sm, gap: spacing.md }}>
          <Text variant="footnote" tone="secondary" testID="share-count">
            {tn('share.selection.count', items.length)} · {t('share.selection.hint')}
          </Text>
          {needsConsent ? (
            <ConsentCard
              groups={selection.needsConsentFrom}
              usersById={usersById}
              names={consentNames}
              confirmed={confirmed}
              onToggle={() => setConfirmedKey(confirmed ? null : currentKey)}
              onRemove={() => onRemove(consentMediaIds(selection))}
              disabled={busy}
            />
          ) : null}
        </View>

        <View style={{ paddingHorizontal: spacing.lg }}>
          <SectionHeader title={t('share.format.title')} />
          <View style={{ gap: spacing.md }}>
            <FormatPicker value={formatId} onChange={setFormatId} disabled={busy} />
            <FormatPreview media={preview} format={format} />
            {hasVideo ? (
              <Notice icon="videocam-outline" lines={[t('share.format.videoNote')]} testID="share-video-note" />
            ) : null}
          </View>

          <CaptionEditor
            value={caption}
            onChange={setCaption}
            tags={tags}
            onToggleTag={toggleTag}
            onCopy={() => void copy()}
          />

          {items.length > 1 ? (
            <View style={{ marginTop: spacing.xl }}>
              <MultiShareCard
                canRestart={flow.step > 0}
                onRestart={flow.restart}
                onHowTo={() => setHelp({ visible: true, result: null })}
                disabled={busy}
              />
            </View>
          ) : null}

          <SectionHeader title={t('share.soon.sectionTitle')} />
          <Card elevated={false} padding="none">
            {/* Le jour où le partage direct existera, le vrai bouton remplacera cette ligne grisée. */}
            {storyReady ? null : (
              <>
                <SoonRow
                  icon="logo-instagram"
                  title={t('share.soon.storyTitle')}
                  description={t('share.soon.storyWhy')}
                  testID="share-soon-story">
                  <Button
                    title={t('share.soon.storyUseFormat')}
                    onPress={() => setFormatId('9:16')}
                    variant="tonal"
                    size="sm"
                    icon="phone-portrait-outline"
                    disabled={formatId === '9:16' || busy}
                    haptic="selection"
                    testID="share-use-story-format"
                  />
                </SoonRow>
                <Divider inset={spacing.lg} />
              </>
            )}
            <SoonRow
              icon="film-outline"
              title={t('share.soon.souvenirTitle')}
              description={t('share.soon.souvenirWhy')}
              testID="share-soon-souvenir"
            />
          </Card>
        </View>
      </KeyboardAwareScrollView>

      {/* La feuille reste montée : c'est `visible` qui l'ouvre et la ferme. */}
      <CarouselHelpSheet
        visible={help.visible}
        onClose={() => setHelp((current) => ({ ...current, visible: false }))}
        result={help.result}
      />
    </Screen>
  );
}
