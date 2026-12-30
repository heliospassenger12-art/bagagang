import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { fillEmptySlots } from '@/domain/postcardDefaults';
import { setSlotPhoto } from '@/domain/postcardEdit';
import { POSTCARD_TEMPLATE_IDS, buildBlankDesign, buildTemplateDesign, surpriseDesign, type PostcardTemplateId } from '@/domain/postcardTemplates';
import { cardSize, POSTCARD_LIMITS, type PostcardDesign, type PostcardOrientation, type PostcardPhoto } from '@/domain/postcards';
import { routeLabel } from '@/domain/roadTrip';
import { errorMessage } from '@/features/common/errorMessage';
import { goBackOr } from '@/features/planning/planDisplay';
import { Notice } from '@/features/share/Notice';
import { TripUnavailable } from '@/features/trip';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t, tn } from '@/i18n';
import { serviceErrorCode } from '@/services/errors';
import { uriFor } from '@/services/files';
import {
  discardPostcardFiles,
  importDefaultPostcardPhotos,
  importPostcardPhotoFromMedia,
  type AlbumPhotoImport,
} from '@/services/postcards';
import { BrandTitle, elevation, Icon, memoryColors, PressableScale, Rays, roundColor, Screen, SegmentedControl, STICKER_PICTURES, StickerTop, Text, useTheme } from '@/ui';

import { askAlbumPhotoConsent } from './albumPhotoConsent';
import { PostcardEditor } from './editor/PostcardEditor';
import { defaultPostcardTitle, postcardsPath, templateContextFor } from './postcardContext';
import { PostcardFront } from './render/PostcardFront';
import { templateSamples } from './templateSamples';
import { TemplateTile } from './TemplateTile';

/**
 * « Nouvelle carte » : on choisit un modèle (ou une carte vierge, ou « Surprends-moi »), puis
 * l'éditeur s'ouvre. Avec `?mediaId=…`, la photo d'album désignée est déjà posée sur la carte ;
 * si c'est celle d'un autre participant, on demande d'abord si l'on a son accord (sinon rien n'est copié).
 * Sans `mediaId`, les propres photos du voyage de la personne remplissent d'office les emplacements
 * (« Photos du voyage ajoutées ») ; sans photo à elle, les modèles restent comme avant.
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

/** Photos du voyage posées d'office (aucune demande d'accord : ce sont les siennes). */
type DefaultsState = { status: 'loading' } | { status: 'ready'; photos: PostcardPhoto[] };

const COLUMNS = 2;
const SURPRISE = memoryColors.all;
/** Toujours les mêmes listes : les aperçus ne se redessinent pas pour rien. */
const SAMPLES = Object.fromEntries(POSTCARD_TEMPLATE_IDS.map((id) => [id, templateSamples(id)])) as Record<PostcardTemplateId, ReturnType<typeof templateSamples>>;

/** Mélange une copie de la liste (« Surprends-moi » varie aussi l'ordre des photos). */
function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function NewPostcardContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const theme = useTheme();
  const { spacing, radius } = theme;
  const params = useLocalSearchParams<{ mediaId?: string | string[] }>();
  const mediaId = Array.isArray(params.mediaId) ? params.mediaId[0] : params.mediaId;
  const [orientation, setOrientation] = useState<PostcardOrientation>('landscape');
  const [chosen, setChosen] = useState<PostcardDesign | null>(null);
  const [photo, setPhoto] = useState<PhotoState>(mediaId ? { status: 'loading' } : { status: 'none' });
  const [gridWidth, setGridWidth] = useState(0);
  const [defaults, setDefaults] = useState<DefaultsState>(mediaId ? { status: 'ready', photos: [] } : { status: 'loading' });
  // La personne peut retirer les photos posées d'office (« Sans photo ») puis les remettre.
  const [useDefaults, setUseDefaults] = useState(true);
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

  // Sans photo désignée : on copie d'office ses propres photos du voyage (le service revérifie tout).
  useEffect(() => {
    if (mediaId) return;
    let cancelled = false;
    let copies: string[] = [];
    importDefaultPostcardPhotos(tripId, me.id, POSTCARD_LIMITS.photoSlots)
      .catch(() => [] as PostcardPhoto[])
      .then((photos) => {
        copies = photos.map((entry) => entry.file);
        if (cancelled) {
          void discardPostcardFiles(copies);
          return;
        }
        setDefaults({ status: 'ready', photos });
      });
    return () => {
      cancelled = true;
      // Écran quitté sans ouvrir l'éditeur : les copies ne servent à rien.
      if (copies.length > 0 && !handedOver.current) void discardPostcardFiles(copies);
    };
  }, [tripId, mediaId, me.id]);

  const ready = photo.status === 'ready' ? photo.photo : null;
  const tripPhotos = defaults.status === 'ready' ? defaults.photos : [];
  const activeDefaults = useDefaults ? tripPhotos : [];
  const withPhoto = (design: PostcardDesign, photos: readonly PostcardPhoto[] = activeDefaults) => {
    if (ready) return setSlotPhoto(design, 0, ready);
    return photos.length > 0 ? fillEmptySlots(design, photos) : design;
  };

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
        // Toutes les copies (même celles qui ne servent pas) : l'éditeur efface les inutilisées en partant.
        initialSessionFiles={ready ? [ready.file] : tripPhotos.map((entry) => entry.file)}
        onExit={() => goBackOr(postcardsPath(tripId))}
      />
    );
  }

  const tileWidth = gridWidth > 0 ? Math.floor((gridWidth - spacing.md * (COLUMNS - 1)) / COLUMNS) : 0;
  const shape = cardSize(orientation, 100);
  // En portrait, la vignette est limitée en hauteur pour que la grille reste lisible.
  const cardWidth = Math.min(tileWidth - spacing.sm * 2, (190 * shape.width) / shape.height);
  const thumbHeight = (cardWidth * shape.height) / shape.width;

  const previewHeight = thumbHeight;
  const busy = photo.status === 'loading' || defaults.status === 'loading';

  return (
    <Screen
      padded={false}
      edges={['bottom']}
      testID="new-postcard-screen">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <StickerTop
          title={t('postcards.create.question')}
          subtitle={routeLabel(trip.destination) || trip.name}
          colors={memoryColors.postcards}
          sticker="mailer"
          back={() => goBackOr(postcardsPath(tripId))}
        />
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.md }}>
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
        {tripPhotos.length > 0 ? (
          <TripPhotosBanner
            photos={tripPhotos}
            active={useDefaults}
            onToggle={() => setUseDefaults((value) => !value)}
          />
        ) : null}

        {!ready && activeDefaults.length === 0 && !busy ? (
          <Text variant="footnote" tone="secondary" testID="new-postcard-samples">
            {t('postcards.create.samples')}
          </Text>
        ) : null}

        <View style={[styles.grid, { gap: spacing.md }]} onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
          {tileWidth > 0 ? (
            <>
              <PressableScale
                onPress={() => {
                  // Les photos sont aussi tirées dans un autre ordre : chaque surprise est différente.
                  const photos = shuffled(activeDefaults);
                  start(withPhoto(surpriseDesign(withPhoto(blank, photos), templateCtx, Math.random), photos));
                }}
                disabled={busy}
                haptic="medium"
                accessibilityRole="button"
                accessibilityLabel={`${t('postcards.create.surprise')}. ${t('postcards.create.surpriseHint')}`}
                style={[styles.surprise, elevation(theme, 'sm'), { borderRadius: radius.xl, paddingLeft: spacing.lg, backgroundColor: SURPRISE.fill }]}
                testID="new-postcard-surprise">
                <View style={styles.surpriseRays} pointerEvents="none">
                  <Rays size={280} color={SURPRISE.ink} strength={0.45} />
                </View>
                <View style={styles.bannerTexts}>
                  <BrandTitle size={24} color={SURPRISE.ink}>
                    {t('postcards.create.surprise')}
                  </BrandTitle>
                  <Text variant="subhead" style={{ color: SURPRISE.ink }}>
                    {t('postcards.create.surpriseHint')}
                  </Text>
                </View>
                <Image source={STICKER_PICTURES.trunk as number} contentFit="contain" accessible={false} style={styles.surpriseArt} />
              </PressableScale>
              {choices.map(({ id, design }, index) => (
                <TemplateTile
                  key={id}
                  label={t(`postcards.templates.${id}`)}
                  colors={roundColor(index)}
                  accessibilityLabel={t('postcards.create.chooseTemplate', { name: t(`postcards.templates.${id}`) })}
                  width={tileWidth}
                  previewHeight={previewHeight}
                  onPress={() => start(design)}
                  disabled={busy}
                  testID={`new-postcard-${id}`}>
                  <PostcardFront design={withPhoto(design)} samples={SAMPLES[id]} width={cardWidth} fast />
                </TemplateTile>
              ))}
              <TemplateTile
                label={t('postcards.templates.blank')}
                colors={roundColor(choices.length)}
                width={tileWidth}
                previewHeight={previewHeight}
                onPress={() => start(blank)}
                disabled={busy}
                testID="new-postcard-blank">
                <PostcardFront design={withPhoto(blank)} width={cardWidth} fast />
              </TemplateTile>
            </>
          ) : null}
        </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

interface TripPhotosBannerProps {
  photos: readonly PostcardPhoto[];
  /** Vrai : les photos sont posées sur les modèles ; faux : modèles sans photo. */
  active: boolean;
  onToggle: () => void;
}

const THUMB = 44;

/**
 * « Photos du voyage ajoutées — touchez pour changer » : petites vignettes des photos posées
 * d'office. Toucher le bandeau les retire (modèles sans photo) ou les remet.
 */
function TripPhotosBanner({ photos, active, onToggle }: TripPhotosBannerProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();
  const shown = photos.slice(0, 3);
  const title = active ? tn('postcards.create.tripPhotos', photos.length) : t('postcards.create.tripPhotosOff');
  const hint = active ? t('postcards.create.tripPhotosHint') : t('postcards.create.tripPhotosOffHint');
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      testID="new-postcard-trip-photos"
      style={({ pressed }) => [
        styles.banner,
        {
          backgroundColor: active ? colors.successSoft : colors.surfaceAlt,
          borderRadius: radius.md,
          padding: spacing.md,
          gap: spacing.md,
        },
        pressed ? { opacity: 0.8 } : null,
      ]}>
      <View style={[styles.thumbs, { width: THUMB + (shown.length - 1) * 14 }]}>
        {shown.map((entry, index) => (
          <Image
            key={entry.file}
            source={{ uri: uriFor(entry.file) ?? undefined }}
            contentFit="cover"
            accessible={false}
            style={[
              styles.thumb,
              {
                left: index * 14,
                zIndex: shown.length - index,
                borderRadius: radius.sm,
                borderColor: colors.surface,
                backgroundColor: colors.surfaceAlt,
                opacity: active ? 1 : 0.45,
              },
            ]}
          />
        ))}
      </View>
      <View style={[styles.bannerTexts, { gap: 2 }]}>
        <Text variant="subhead" weight="semibold" numberOfLines={2}>
          {title}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={3}>
          {hint}
        </Text>
      </View>
      <Icon name={active ? 'checkmark-circle' : 'add-circle-outline'} size={24} tone={active ? 'success' : 'primary'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  surprise: { width: '100%', height: 124, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  surpriseRays: { position: 'absolute', right: -70, top: -78 },
  surpriseArt: { width: 130, height: 112, marginRight: 10, transform: [{ rotate: '6deg' }] },
  banner: { flexDirection: 'row', alignItems: 'center' },
  bannerTexts: { flex: 1 },
  thumbs: { height: THUMB },
  thumb: { position: 'absolute', top: 0, width: THUMB, height: THUMB, borderWidth: 2 },
});
