import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { BOOK_PAGE, bookAlbums, bookSelection, buildTripBook, type BookLabels } from '@/domain/tripBook';
import type { ID } from '@/domain/types';
import { dePrefix } from '@/features/albums/albumModel';
import { TripUnavailable } from '@/features/trip';
import { tripCover } from '@/features/trip/tripCover';
import { t, tn } from '@/i18n';
import { publicSite } from '@/services/publicSite';
import { Button, CheckCircle, confirm, EmptyState, Icon, memoryColors, PressableScale, ProgressBar, Screen, StickerTop, SwitchRow, Text, useBrandFont, useTheme, VisibilityBadge } from '@/ui';

import { BookPageView } from './BookPageView';
import { PrintSheet } from './PrintSheet';
import { useBookFile } from './useBookFile';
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
  const input = useMemo(
    () => ({ trip, viewerId: me.id, names: members.map((user) => user.name), events, photos: here, site: publicSite(), labels: LABELS }),
    [trip, me.id, members, events, here],
  );
  const pages = useMemo(() => (ready ? buildTripBook(input) : []), [ready, input]);
  const [current, setCurrent] = useState(0);
  const [printing, setPrinting] = useState(false);
  const pageWidth = Math.min(Math.round(width * 0.74), 340);
  const step = pageWidth + spacing.md;
  const cover = tripCover(trip) as number;
  // Pas de livre à montrer : ce qui manque, précisément.
  const picks = choices.some(({ album, preselected }) => isPicked(album.id, preselected));
  const why = !ready ? 'book.loading' : !picks ? 'book.nothingPicked' : selection.photos.length === 0 ? 'book.onlyOthers' : 'book.notHere';
  const book = useBookFile({ pages, photos: uris, cover, tripName: trip.name, title: t('book.title'), printer: false });
  const { progress } = book;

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
            title={progress ? t('book.creating', { done: Math.min(progress.done + 1, progress.total), total: progress.total }) : book.ready ? t('book.share') : t('book.create')}
            icon={book.ready ? 'share-outline' : 'book-outline'}
            onPress={() => void (book.ready ? book.share() : book.create())}
            disabled={pages.length === 0 || !!progress}
            fullWidth
            testID={book.ready ? 'book-share' : 'book-create'}
          />
          {book.ready ? <Button title={t('book.print')} icon="print-outline" variant="tonal" onPress={() => setPrinting(true)} fullWidth testID="book-print" /> : null}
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
              {book.ready ? `${t('book.ready')} ` : ''}
              {t('book.page', { page: Math.min(current, pages.length - 1) + 1, total: pages.length })}
            </Text>
          </View>
        ) : (
          <View style={[styles.waiting, { height: (pageWidth * BOOK_PAGE.height) / BOOK_PAGE.width, gap: spacing.md }]}>
            {ready ? null : <ActivityIndicator color={memoryColors.all.fill} />}
            <Text tone="secondary" align="center" style={{ paddingHorizontal: spacing.xl }} testID="book-why">
              {t(why)}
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
      {book.ready ? <PrintSheet visible={printing} onClose={() => setPrinting(false)} input={input} photos={uris} cover={cover} /> : null}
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
