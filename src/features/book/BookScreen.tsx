import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { BOOK_PAGE, bookAlbums, bookFileName, bookSelection, buildTripBook, type BookLabels } from '@/domain/tripBook';
import type { ID } from '@/domain/types';
import { dePrefix } from '@/features/albums/albumModel';
import { TripUnavailable } from '@/features/trip';
import { tripCover } from '@/features/trip/tripCover';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { publicSite } from '@/services/publicSite';
import { downloadRecap } from '@/services/recapImage';
import { shareFile } from '@/services/share';
import { dropTripBook, makeTripBook } from '@/services/tripBookPdf';
import { Button, CheckCircle, confirm, EmptyState, Icon, memoryColors, PressableScale, ProgressBar, Screen, StickerTop, SwitchRow, Text, useBrandFont, useTheme, useToast, VisibilityBadge } from '@/ui';

import { BookPageView } from './BookPageView';
import { useBookPhotos } from './useBookPhotos';

const LABELS: BookLabels = {
  gang: t('book.gang'),
  day: (count) => t('book.day', { count }),
  others: t('book.others'),
  days: (count) => tn('book.days', count),
  photos: (count) => tn('book.photos', count),
  end: t('book.end'),
  brand: t('book.brand'),
  own: t('book.own'),
  best: t('book.best'),
  notes: t('book.notes'),
  prompts: [t('book.promptLaugh'), t('book.promptMeal'), t('book.promptWords'), t('book.promptNext')],
  glue: t('book.glue'),
};

/**
 * « Le livre du voyage » : on le feuillette, on choisit ses albums, puis on le garde en PDF. Gratuit, fabriqué sur
 * l'appareil ; rien ne part sans « Partager ». Règles de ce qui y entre : `src/domain/tripBook.ts`.
 */
export function BookScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  // `key` : en changeant d'identité, les choix et les accords repartent de zéro.
  return <BookContent key={ctx.me.id} ctx={ctx} />;
}

function BookContent({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me, members } = ctx;
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  useBrandFont();
  const albums = useRows('albums', (row) => row.tripId === tripId, [tripId]);
  const media = useRows('media', (row) => row.tripId === tripId, [tripId]);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);

  const choices = useMemo(() => bookAlbums({ trip, viewerId: me.id, albums, media }), [trip, me.id, albums, media]);
  /** Albums cochés ou décochés à la main ; les autres gardent leur choix d'office. */
  const [picked, setPicked] = useState<Readonly<Record<ID, boolean>>>({});
  const [agreed, setAgreed] = useState<ReadonlySet<ID>>(new Set());
  const isPicked = (albumId: ID, preselected: boolean) => picked[albumId] ?? preselected;
  const selection = useMemo(
    () =>
      bookSelection({
        trip,
        viewerId: me.id,
        albums,
        media,
        albumIds: new Set(choices.filter(({ album, preselected }) => picked[album.id] ?? preselected).map(({ album }) => album.id)),
        agreed,
      }),
    [trip, me.id, albums, media, choices, picked, agreed],
  );
  const { here, uris, missing, ready } = useBookPhotos(selection.photos);
  const pages = useMemo(
    () => (ready ? buildTripBook({ trip, viewerId: me.id, names: members.map((user) => user.name), events, photos: here, site: publicSite(), labels: LABELS }) : []),
    [ready, trip, me.id, members, events, here],
  );

  const [current, setCurrent] = useState(0);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [made, setMade] = useState<{ uri: string; pages: typeof pages } | null>(null);
  // Un livre fabriqué avant un changement ne se partage plus.
  const book = made && made.pages === pages ? made.uri : null;
  useEffect(() => (made ? () => dropTripBook(made.uri) : undefined), [made]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const pageWidth = Math.min(Math.round(width * 0.74), 340);
  const step = pageWidth + spacing.md;
  const cover = tripCover(trip);

  const create = async () => {
    if (progress) return;
    setProgress({ done: 0, total: pages.length });
    const uri = await makeTripBook({ pages, photos: uris, cover: cover as number, tripName: trip.name, title: t('book.title') }, (done, total) => {
      if (alive.current) setProgress({ done, total });
    });
    if (!alive.current) {
      if (uri) dropTripBook(uri);
      return;
    }
    setProgress(null);
    if (!uri) {
      toast.show(t('book.failed'), { tone: 'danger' });
      return;
    }
    haptics.success();
    setMade({ uri, pages });
  };

  // Un deuxième toucher exprès : Safari n'ouvre le partage que juste après un geste.
  const share = async (uri: string) => {
    const fileName = bookFileName(trip.name, t('book.title'));
    const outcome = await shareFile({ uri, mimeType: 'application/pdf', fileName }, { dialogTitle: t('book.title') });
    if (outcome.status === 'shared') return;
    // Pas de feuille de partage (ordinateur) : le livre va dans les téléchargements.
    if (downloadRecap(uri, fileName)) toast.show(t('book.downloaded'), { tone: 'success' });
    else toast.show(t('book.failed'), { tone: 'danger' });
  };

  const toggleOthers = async (authorId: ID, name: string, on: boolean) => {
    if (on && !(await confirm({ title: t('book.consentTitle', { de: dePrefix(name), name }), message: t('book.consentMessage'), confirmLabel: t('book.consentConfirm') }))) return;
    setAgreed((before) => {
      const next = new Set(before);
      if (on) next.add(authorId);
      else next.delete(authorId);
      return next;
    });
  };

  const top = <StickerTop title={t('book.title')} subtitle={trip.name} colors={memoryColors.all} sticker="scrapbook" />;

  if (choices.length === 0) {
    return (
      <Screen padded={false} edges={['bottom']} scroll testID="book-screen">
        {top}
        <EmptyState
          sticker="instant"
          title={t('book.emptyTitle')}
          message={t('book.emptyMessage')}
          actionLabel={t('book.emptyAction')}
          onAction={() => router.push(`/trip/${tripId}/albums`)}
          testID="book-empty"
        />
      </Screen>
    );
  }

  return (
    <Screen
      padded={false}
      edges={[]}
      scroll
      footer={
        <View style={{ gap: spacing.sm }}>
          {progress ? <ProgressBar value={progress.done / Math.max(1, progress.total)} /> : null}
          <Button
            title={progress ? t('book.creating', { done: Math.min(progress.done + 1, progress.total), total: progress.total }) : book ? t('book.share') : t('book.create')}
            icon={book ? 'share-outline' : 'book-outline'}
            onPress={() => void (book ? share(book) : create())}
            disabled={pages.length === 0 || !!progress}
            fullWidth
            testID={book ? 'book-share' : 'book-create'}
          />
        </View>
      }
      testID="book-screen">
      {top}
      <View style={{ gap: spacing.lg, paddingVertical: spacing.lg }}>
        {pages.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <FlatList
              data={pages}
              keyExtractor={(_, index) => String(index)}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={step}
              decelerationRate="fast"
              initialNumToRender={2}
              windowSize={5}
              getItemLayout={(_, index) => ({ length: step, offset: step * index, index })}
              contentContainerStyle={{ paddingHorizontal: (width - pageWidth) / 2 }}
              onScroll={(event) => setCurrent(Math.max(0, Math.min(pages.length - 1, Math.round(event.nativeEvent.contentOffset.x / step))))}
              scrollEventThrottle={64}
              renderItem={({ item, index }) => (
                <View
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={t('book.pageA11y', { page: index + 1, total: pages.length })}
                  style={[styles.page, { marginRight: spacing.md, borderRadius: radius.md }]}>
                  <BookPageView page={item} width={pageWidth} photos={uris} cover={cover} />
                </View>
              )}
              testID="book-pages"
            />
            <Text variant="footnote" weight="semibold" tone="secondary" align="center" testID="book-count">
              {book ? `${t('book.ready')} ` : ''}
              {t('book.page', { page: Math.min(current, pages.length - 1) + 1, total: pages.length })}
            </Text>
          </View>
        ) : (
          <View style={[styles.waiting, { height: (pageWidth * BOOK_PAGE.height) / BOOK_PAGE.width, gap: spacing.md }]}>
            {ready ? null : <ActivityIndicator color={memoryColors.all.fill} />}
            <Text tone="secondary" align="center">
              {t(ready ? 'book.nothingPicked' : 'book.loading')}
            </Text>
          </View>
        )}

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <Text variant="headline">{t('book.albums')}</Text>
          {choices.map(({ album, photos, preselected }) => {
            const checked = isPicked(album.id, preselected);
            const toggle = () => setPicked((before) => ({ ...before, [album.id]: !checked }));
            return (
              <PressableScale
                key={album.id}
                onPress={toggle}
                haptic="selection"
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                accessibilityLabel={`${album.name}, ${tn('book.photos', photos)}`}
                style={[styles.album, { gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface }]}
                testID={`book-album-${album.id}`}>
                <CheckCircle checked={checked} accessibilityLabel={album.name} />
                <View style={styles.flex}>
                  <Text weight="semibold" numberOfLines={1}>
                    {album.name}
                  </Text>
                  <Text variant="footnote" tone="secondary">
                    {tn('book.photos', photos)}
                  </Text>
                </View>
                <VisibilityBadge visibility={album.visibility} sharedWithCount={album.sharedWith.length} />
              </PressableScale>
            );
          })}
          {selection.others.map(({ authorId, photos }) => {
            const name = members.find((user) => user.id === authorId)?.name.trim() || t('book.someone');
            return (
              <SwitchRow
                key={authorId}
                label={tn('book.othersPhotos', photos, { de: dePrefix(name), name })}
                value={agreed.has(authorId)}
                onValueChange={(on) => void toggleOthers(authorId, name, on)}
                testID={`book-others-${authorId}`}
              />
            );
          })}
          {selection.left > 0 ? <Text variant="footnote" tone="secondary">{tn('book.tooMany', selection.left)}</Text> : null}
          {missing > 0 ? <Text variant="footnote" tone="secondary">{tn('book.missing', missing)}</Text> : null}
          <View style={[styles.note, { gap: spacing.sm }]}>
            <Icon name="lock-closed-outline" size={16} tone="secondary" />
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              {t('book.privacy')}
            </Text>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { overflow: 'hidden' },
  waiting: { alignItems: 'center', justifyContent: 'center' },
  album: { flexDirection: 'row', alignItems: 'center' },
  note: { flexDirection: 'row', alignItems: 'flex-start' },
});
