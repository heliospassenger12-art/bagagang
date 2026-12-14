import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { setSlotPhoto } from '@/domain/postcardEdit';
import { POSTCARD_TEMPLATE_IDS, buildBlankDesign, buildTemplateDesign, surpriseDesign } from '@/domain/postcardTemplates';
import { cardSize, type PostcardDesign, type PostcardOrientation, type PostcardPhoto } from '@/domain/postcards';
import { errorMessage } from '@/features/common/errorMessage';
import { goBackOr } from '@/features/planning/planDisplay';
import { Notice } from '@/features/share/Notice';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { serviceErrorCode } from '@/services/errors';
import { discardPostcardFiles, importPostcardPhotoFromMedia, type AlbumPhotoImport } from '@/services/postcards';
import { Icon, Screen, ScreenHeader, SegmentedControl, useTheme } from '@/ui';

import { askAlbumPhotoConsent } from './albumPhotoConsent';
import { PostcardEditor } from './editor/PostcardEditor';
import { defaultPostcardTitle, postcardsPath, templateContextFor } from './postcardContext';
import { PostcardFront } from './render/PostcardFront';
import { TemplateTile } from './TemplateTile';

/**
 * « Nouvelle carte » : on choisit un modèle (ou une carte vierge, ou « Surprends-moi »), puis
 * l'éditeur s'ouvre. Avec `?mediaId=…`, la photo d'album désignée est déjà posée sur la carte ;
 * si c'est celle d'un autre participant, on demande d'abord si l'on a son accord (sinon rien n'est copié).
 */
export default function NewPostcardScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  // `key` : en changeant d'identité, on repart du choix du modèle (rien d'une autre personne ne reste).
  return <NewPostcardContent key={ctx.me.id} ctx={ctx} />;
}

type PhotoState =
  | { status: 'none' }
  | { status: 'loading' }
  | { status: 'ready'; photo: PostcardPhoto; consentFrom: string | null }
  | { status: 'refused'; message: string }
  /** Photo d'un autre participant, sans son accord : rien n'a été copié. */
  | { status: 'declined' };

const COLUMNS = 2;

function NewPostcardContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const params = useLocalSearchParams<{ mediaId?: string | string[] }>();
  const mediaId = Array.isArray(params.mediaId) ? params.mediaId[0] : params.mediaId;
  const [orientation, setOrientation] = useState<PostcardOrientation>('landscape');
  const [chosen, setChosen] = useState<PostcardDesign | null>(null);
  const [photo, setPhoto] = useState<PhotoState>(mediaId ? { status: 'loading' } : { status: 'none' });
  const [gridWidth, setGridWidth] = useState(0);
  const templateCtx = useMemo(() => templateContextFor(trip, me), [trip, me]);
  // Auteur de la photo demandée : son prénom apparaît dans la question d'accord.
  const requested = useRow('media', mediaId);
  const authorName = requested ? (usersById[requested.authorId]?.name ?? '') : '';

  // Photo d'album choisie d'avance : le service vérifie les droits puis en fait une copie pour la carte.
  const handedOver = useRef(false);
  useEffect(() => {
    // Une fois l'éditeur ouvert, c'est lui qui s'occupe de la copie (il l'efface si elle ne sert pas).
    handedOver.current = chosen !== null;
  }, [chosen]);
  useEffect(() => {
    if (!mediaId) return;
    let cancelled = false;
    let copied: string | null = null;
    const importPhoto = async (): Promise<AlbumPhotoImport | null> => {
      try {
        return await importPostcardPhotoFromMedia(tripId, mediaId, me.id);
      } catch (error) {
        // Photo d'un autre participant : le service n'a rien copié. On demande si l'on a son accord.
        if (serviceErrorCode(error) !== 'needs-author' || cancelled) throw error;
        const agreed = await askAlbumPhotoConsent(authorName);
        if (cancelled) return null;
        if (!agreed) {
          setPhoto({ status: 'declined' });
          return null;
        }
        return importPostcardPhotoFromMedia(tripId, mediaId, me.id, { authorConsent: true });
      }
    };
    importPhoto()
      .then((result) => {
        if (!result) return;
        copied = result.photo.file;
        if (cancelled) {
          void discardPostcardFiles([copied]);
          return;
        }
        setPhoto({
          status: 'ready',
          photo: result.photo,
          consentFrom: result.needsAuthorConsent ? (usersById[result.authorId]?.name ?? '') : null,
        });
      })
      .catch((error: unknown) => {
        if (!cancelled) setPhoto({ status: 'refused', message: errorMessage(error) });
      });
    return () => {
      cancelled = true;
      // Écran quitté avant d'ouvrir l'éditeur : la copie ne sert à rien, on l'efface.
      if (copied && !handedOver.current) void discardPostcardFiles([copied]);
    };
    // La copie n'est faite qu'une fois par photo demandée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, mediaId, me.id]);

  const ready = photo.status === 'ready' ? photo.photo : null;
  const withPhoto = (design: PostcardDesign) => (ready ? setSlotPhoto(design, 0, ready) : design);

  const choices = useMemo(
    () => POSTCARD_TEMPLATE_IDS.map((id) => ({ id, design: buildTemplateDesign(id, templateCtx, orientation) })),
    [templateCtx, orientation],
  );
  const blank = useMemo(() => buildBlankDesign(templateCtx, orientation), [templateCtx, orientation]);

  const start = (design: PostcardDesign) => setChosen(withPhoto(design));

  if (chosen) {
    return (
      <PostcardEditor
        ctx={ctx}
        postcardId={null}
        initialTitle={defaultPostcardTitle(trip)}
        initialDesign={chosen}
        initialSessionFiles={ready ? [ready.file] : []}
        onExit={() => goBackOr(postcardsPath(tripId))}
      />
    );
  }

  const tileWidth = gridWidth > 0 ? Math.floor((gridWidth - spacing.md * (COLUMNS - 1)) / COLUMNS) : 0;
  const shape = cardSize(orientation, 100);
  // En portrait, la vignette est limitée en hauteur pour que la grille reste lisible.
  const cardWidth = Math.min(tileWidth - 8, (190 * shape.width) / shape.height);
  const thumbHeight = (cardWidth * shape.height) / shape.width;

  const previewHeight = thumbHeight + 8;
  const busy = photo.status === 'loading';

  return (
    <Screen
      padded={false}
      header={<ScreenHeader title={t('postcards.create.title')} subtitle={t('postcards.create.subtitle')} back={() => goBackOr(postcardsPath(tripId))} />}
      testID="new-postcard-screen">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl, gap: spacing.md }}>
        <SegmentedControl<PostcardOrientation>
          options={[
            { value: 'landscape', label: t('postcards.create.landscape'), icon: 'tablet-landscape-outline' },
            { value: 'portrait', label: t('postcards.create.portrait'), icon: 'tablet-portrait-outline' },
          ]}
          value={orientation}
          onChange={setOrientation}
          accessibilityLabel={t('postcards.create.format')}
          testID="new-postcard-orientation"
        />

        {photo.status === 'loading' ? <Notice icon="hourglass-outline" lines={[t('postcards.create.preparing')]} testID="new-postcard-preparing" /> : null}
        {photo.status === 'ready' ? (
          <Notice
            icon={photo.consentFrom ? 'hand-left-outline' : 'checkmark-circle-outline'}
            tone={photo.consentFrom ? 'warning' : 'success'}
            lines={[
              t('postcards.create.photoReady'),
              ...(photo.consentFrom ? [t('postcards.editor.consent', { names: photo.consentFrom })] : []),
            ]}
            testID="new-postcard-photo-ready"
          />
        ) : null}
        {photo.status === 'refused' ? (
          <Notice icon="alert-circle-outline" tone="danger" title={t('postcards.create.photoRefused')} lines={[photo.message]} testID="new-postcard-photo-refused" />
        ) : null}
        {photo.status === 'declined' ? (
          <Notice
            icon="hand-left-outline"
            title={t('postcards.albumConsent.declinedTitle')}
            lines={[t('postcards.albumConsent.declined')]}
            testID="new-postcard-photo-declined"
          />
        ) : null}

        <View style={[styles.grid, { gap: spacing.md }]} onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
          {tileWidth > 0 ? (
            <>
              <TemplateTile
                label={t('postcards.create.surprise')}
                hint={t('postcards.create.surpriseHint')}
                width={tileWidth}
                previewHeight={previewHeight}
                onPress={() => start(surpriseDesign(withPhoto(blank), templateCtx, Math.random))}
                disabled={busy}
                testID="new-postcard-surprise">
                <Icon name="shuffle" size={40} tone="primary" />
              </TemplateTile>
              <TemplateTile
                label={t('postcards.templates.blank')}
                hint={t('postcards.create.blankHint')}
                width={tileWidth}
                previewHeight={previewHeight}
                onPress={() => start(blank)}
                disabled={busy}
                testID="new-postcard-blank">
                <PostcardFront design={withPhoto(blank)} width={cardWidth} fast />
              </TemplateTile>
              {choices.map(({ id, design }) => (
                <TemplateTile
                  key={id}
                  label={t(`postcards.templates.${id}`)}
                  accessibilityLabel={t('postcards.create.chooseTemplate', { name: t(`postcards.templates.${id}`) })}
                  width={tileWidth}
                  previewHeight={previewHeight}
                  onPress={() => start(design)}
                  disabled={busy}
                  testID={`new-postcard-${id}`}>
                  <PostcardFront design={withPhoto(design)} width={cardWidth} fast />
                </TemplateTile>
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
