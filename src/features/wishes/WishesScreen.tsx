import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { webSearchUrl } from '@/data/transport/build';
import { useTripContext, type TripContext } from '@/data/hooks';
import { placeSearchQuery } from '@/domain/placeLinks';
import type { ID, WishIdea, WishPlace } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { GroupSummaryCard } from '@/features/discover/GroupSummaryCard';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { useWishShare } from '@/features/discover/useWishShare';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { namesWithMe, placePath, swipePath, themesPath } from '@/features/discover/discoverDisplay';
import { useGangSize } from '@/services/companions';
import { addIdeas, addWish, joinIdea, removeIdea, removeMaybe, removeWish, setIdeaOutdoor, setWishMust } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { ServiceError } from '@/services/errors';
import { openOfficialLink } from '@/services/officialLinks';
import {
  ActionSheet,
  Button,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
  InfoButton,
  ListRow,
  Screen,
  ScreenHeader,
  SubTabs,
  Text,
  TextField,
  useTheme,
  useToast,
} from '@/ui';

interface Row {
  key: string;
  title: string;
  userIds: ID[];
  /** Mon envie (je peux la retirer, dire dedans/dehors). */
  mine: WishIdea | null;
  /** Envie d'un autre, à reprendre avec « Moi aussi ». */
  other: WishIdea | null;
  isPlace: boolean;
  /** Lieu voulu par quelqu'un, à reprendre avec « Moi aussi ». */
  place?: WishPlace;
  /** Lieu de MES envies (même privées) : je peux le retirer. */
  myPlaceId?: string;
  /** Personnes pour qui c'est un incontournable (moi compris). */
  mustIds: ID[];
  /** Personnes qui ont répondu « Pourquoi pas ». */
  maybeIds: ID[];
  /** Lieu de MES « pourquoi pas » : je peux le retirer. */
  myMaybeId?: string;
  /** Envie PARTAGÉE (elle est dans l'accord du groupe) : seules celles-là sont « du groupe ». */
  shared?: boolean;
}

/**
 * « Envies » : la LISTE de ce qu'on a aimé (les miennes, celles du groupe), à consulter et à trier ; on vote pour
 * celles des autres (« Moi aussi »). On les choisit dans « Ça vous tente ? » : ce n'est pas une étape du fil. Mes
 * envies suivent le partage de mes goûts (privé par défaut).
 */
export function WishesScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <WishesContent key={ctx.me.id} ctx={ctx} />;
}

/** Dehors, à l'abri, ou peu importe : sert à la « Proposition de séjour » (météo). */
const OUTDOOR_ICONS = { yes: 'sunny-outline', no: 'umbrella-outline', any: 'partly-sunny-outline' } as const;

function WishesContent({ ctx }: { ctx: TripContext }) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const { myRow, agreement, placeName } = useDiscoverData(ctx);
  const gangSize = useGangSize(ctx.trip, me.id);
  const keep = useWishShare(ctx);
  const [draft, setDraft] = useState('');
  // « Mes envies » ou « Le groupe » : choisi depuis Explorer (`?show=mine|group`), modifiable ici.
  const params = useLocalSearchParams<{ show?: string | string[]; add?: string }>();
  const asked = Array.isArray(params.show) ? params.show[0] : params.show;
  const [show, setShow] = useState<'mine' | 'group'>(asked === 'mine' ? 'mine' : 'group');

  // « Ajouter une envie à la main » : ouvert d'office quand il n'y a aucune idée à glisser (`?add=1`).
  const [adding, setAdding] = useState(params.add === '1');

  const myIdeas = useMemo(() => myRow?.ideas ?? [], [myRow]);
  const myPlaces = useMemo(() => myRow?.wishes ?? [], [myRow]);
  const myMaybes = useMemo(() => myRow?.maybes ?? [], [myRow]);

  const rows = useMemo<Row[]>(() => {
    const byKey = new Map<string, Row>();
    for (const vote of agreement.ideas) {
      byKey.set(`idea:${vote.idea.key}`, {
        key: `idea:${vote.idea.key}`,
        title: vote.idea.title,
        userIds: [...vote.userIds],
        mine: null,
        other: vote.idea,
        isPlace: false,
        mustIds: [],
        maybeIds: [],
        shared: true,
      });
    }
    // Mes envies, même privées (je les vois toujours).
    for (const idea of myIdeas) {
      const key = `idea:${idea.key}`;
      const row = byKey.get(key);
      if (row) {
        row.mine = idea;
        if (!row.userIds.includes(me.id)) row.userIds.push(me.id);
      } else {
        byKey.set(key, { key, title: idea.title, userIds: [me.id], mine: idea, other: null, isPlace: false, mustIds: [], maybeIds: [] });
      }
    }
    for (const vote of agreement.wishes) {
      const key = `place:${vote.wish.placeId}`;
      byKey.set(key, { key, title: vote.wish.name, userIds: [...vote.userIds], mine: null, other: null, isPlace: true, place: vote.wish, mustIds: [...vote.mustIds], maybeIds: [...vote.maybeIds], shared: true });
    }
    // Mes lieux (« J'aime » de « Ça vous tente ? », cœur d'une fiche), même privés.
    for (const wish of myPlaces) {
      const key = `place:${wish.placeId}`;
      const row = byKey.get(key);
      if (row) {
        row.myPlaceId = wish.placeId;
        if (!row.userIds.includes(me.id)) row.userIds.push(me.id);
        if (wish.must && !row.mustIds.includes(me.id)) row.mustIds.push(me.id);
      } else {
        byKey.set(key, { key, title: wish.name, userIds: [me.id], mine: null, other: null, isPlace: true, myPlaceId: wish.placeId, mustIds: wish.must ? [me.id] : [], maybeIds: [] });
      }
    }
    // Mes « pourquoi pas », même privés : pas des envies (aucune voix), visibles dans « Mes envies » seulement
    // tant que personne d'autre ne veut le lieu.
    for (const maybe of myMaybes) {
      const key = `place:${maybe.placeId}`;
      const row = byKey.get(key);
      if (row) {
        row.myMaybeId = maybe.placeId;
        if (!row.maybeIds.includes(me.id)) row.maybeIds.push(me.id);
      } else {
        byKey.set(key, { key, title: maybe.name, userIds: [], mine: null, other: null, isPlace: true, mustIds: [], maybeIds: [me.id], myMaybeId: maybe.placeId });
      }
    }
    // Les incontournables d'abord, puis les plus demandées.
    return Array.from(byKey.values()).sort(
      (a, b) =>
        b.mustIds.length - a.mustIds.length ||
        b.userIds.length - a.userIds.length ||
        b.maybeIds.length - a.maybeIds.length ||
        a.title.localeCompare(b.title, 'fr'),
    );
  }, [agreement, myIdeas, myPlaces, myMaybes, me.id]);

  const myRows = rows.filter((row) => row.mine !== null || row.myPlaceId !== undefined || row.myMaybeId !== undefined);
  // « Le groupe » : seulement ce qui est partagé (même compte que « Les envies du groupe » d'Explorer).
  // Mes envies encore privées restent dans « Mes envies ».
  const groupRows = rows.filter((row) => row.shared && row.userIds.length > 0);
  const shownRows = show === 'mine' ? myRows : groupRows;
  const mustLabel = (ids: ID[]) => (ids.length === 1 && ids[0] === me.id ? t('wishes.mustMine') : t('wishes.mustOf', { names: namesWithMe(ids, me.id, ctx.usersById) }));
  const subtitleOf = (row: Row) =>
    [
      row.mustIds.length > 0 ? mustLabel(row.mustIds) : row.isPlace ? t('wishes.place') : null,
      row.userIds.length > 0 ? tn('wishes.votes', row.userIds.length) : null,
      row.maybeIds.length > 0 ? tn('wishes.maybes', row.maybeIds.length) : null,
      row.isPlace ? null : t('discover.links.search'),
    ]
      .filter(Boolean)
      .join(' · ');

  /** Un lieu : sa fiche (son site, l'itinéraire). Une envie écrite n'a pas de lieu : une recherche web, dite sous son nom. */
  const open = (row: Row) => {
    const placeId = row.isPlace ? row.key.slice('place:'.length) : null;
    if (placeId) return router.push(placePath(tripId, placeId) as Href);
    void openOfficialLink(webSearchUrl(placeSearchQuery({ name: row.title, address: '' }, placeName))).then((ok) => {
      if (!ok) toast.show(t('wishes.events.cannotOpen'), { tone: 'danger' });
    });
  };

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      const tooMany = error instanceof ServiceError && error.code === 'invalid' && error.message.includes('too many');
      toast.show(tooMany ? t(error.message.includes('wishes') ? 'wishes.tooManyPlaces' : 'wishes.tooMany') : errorMessage(error), { tone: 'danger' });
    }
  };

  const add = () =>
    run(async () => {
      if (draft.trim() === '') return;
      const count = await addIdeas(tripId, draft, me.id);
      setDraft('');
      haptics.success();
      if (count > 0) keep.wished(tn('wishes.added', count));
      else toast.show(t('wishes.nothingNew'));
    });

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          look="wishes"
          sticker="cones"
          title={t('wishes.title')}
          back
          right={<InfoButton title={t('wishes.title')} lines={[t('wishes.info')]} testID="wishes-info" />}
        />
      }
      testID="wishes-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        {keep.together && keep.isPrivate && myRows.length > 0 ? (
          <Card testID="wishes-private">
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Icon name="lock-closed-outline" tone="secondary" />
              <Text variant="headline" style={styles.flex}>
                {t('wishes.privateTitle')}
              </Text>
            </View>
            <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
              {t('wishes.privateHint')}
            </Text>
            <Button
              title={t('wishes.share')}
              icon="people-outline"
              variant="secondary"
              size="sm"
              onPress={() => void keep.share(true)}
              style={{ marginTop: spacing.sm, alignSelf: 'flex-start' }}
              testID="wishes-share"
            />
          </Card>
        ) : null}

        {/* Toujours là, même la liste remplie : une testeuse ne retrouvait plus « Ça vous tente ? ». */}
        {myRows.length > 0 ? <Button title={t('wishes.continue')} icon="heart-outline" variant="accent" fullWidth onPress={() => router.push(swipePath(tripId))} testID="wishes-continue" /> : null}

        <View style={{ gap: spacing.sm }}>
          <SubTabs
            options={[
              { value: 'mine', label: t('wishes.mineTitle'), icon: 'heart-outline', tone: 'accent', badge: myRows.length },
              { value: 'group', label: t('wishes.listTitle'), icon: 'people-outline', tone: 'primary', badge: groupRows.length },
            ]}
            value={show}
            onChange={setShow}
            accessibilityLabel={t('wishes.show')}
            testID="wishes-show"
          />
          {show === 'group' && ctx.members.length > 1 ? <GroupSummaryCard tripId={tripId} agreement={agreement} myRow={myRow} usersById={ctx.usersById} gangSize={gangSize} /> : null}
          <Card padding="none" testID="wishes-list">
            {shownRows.length === 0 ? (
              <View style={{ padding: spacing.lg, gap: spacing.md }}>
                <Text tone="secondary">{show === 'mine' ? t('wishes.mineEmpty') : t('wishes.empty')}</Text>
                {show === 'mine' ? <Button title={t('wishes.swipe')} icon="heart-outline" variant="tonal" onPress={() => router.push(themesPath(tripId))} testID="wishes-swipe" /> : null}
              </View>
            ) : (
              shownRows.map((row, index) => (
                <View key={row.key}>
                  {index > 0 ? <Divider inset={spacing.lg} /> : null}
                  <ListRow
                    title={row.title}
                    subtitle={subtitleOf(row)}
                    accessibilityLabel={`${t('wishes.votesA11y', { title: row.title, votes: subtitleOf(row) })}. ${row.isPlace ? t('discover.swipe.details') : t('discover.links.search')}`}
                    onPress={() => open(row)}
                    left={<Icon name={row.mustIds.length > 0 ? 'star' : row.userIds.length === 0 ? 'thumbs-up-outline' : row.isPlace ? 'location-outline' : 'bulb-outline'} tone={row.mustIds.length > 0 ? 'primary' : 'accent'} />}
                    action={<RowActions row={row} tripId={tripId} me={me.id} run={run} onWished={keep.wished} />}
                    testID={`wish-row-${row.key}`}
                  />
                </View>
              ))
            )}
          </Card>
        </View>

        {/* La saisie libre, repliée : on choisit surtout dans « Ça vous tente ? ». */}
        {adding ? (
          <View style={{ gap: spacing.sm }}>
            <TextField
              label={t('wishes.addLabel')}
              placeholder={t('wishes.addPlaceholder')}
              value={draft}
              onChangeText={setDraft}
              multiline
              numberOfLines={3}
              testID="wishes-input"
            />
            <Button title={t('wishes.add')} icon="add" onPress={() => void add()} disabled={draft.trim() === ''} testID="wishes-add" />
          </View>
        ) : (
          <Button title={t('wishes.addByHand')} icon="create-outline" variant="ghost" size="sm" onPress={() => setAdding(true)} style={styles.centered} testID="wishes-add-open" />
        )}
      </View>
      {keep.sheet}
    </Screen>
  );
}

function RowActions({
  row,
  tripId,
  me,
  run,
  onWished,
}: {
  row: Row;
  tripId: ID;
  me: ID;
  run: (action: () => Promise<unknown>) => Promise<void>;
  /** « Moi aussi » : qui voit cette envie. */
  onWished: () => void;
}) {
  const { spacing } = useTheme();
  const toast = useToast();
  const [menu, setMenu] = useState(false);
  if (row.mine) {
    const idea = row.mine;
    const weather = idea.outdoor === null ? 'any' : idea.outdoor ? 'yes' : 'no';
    // Un choix écrit en toutes lettres : une icône « ? » qui changeait sans rien dire semblait cassée.
    const choose = (value: boolean | null, said: string) =>
      void run(async () => {
        await setIdeaOutdoor(tripId, idea.key, value, me);
        haptics.selection();
        toast.show(said, { tone: 'success' });
      });
    return (
      <View style={[styles.row, { gap: spacing.xs }]}>
        <IconButton
          icon={OUTDOOR_ICONS[weather]}
          onPress={() => setMenu(true)}
          accessibilityLabel={`${idea.title} : ${t(`wishes.outdoor.${weather}`)}. ${t('wishes.outdoor.change')}`}
          testID={`wish-outdoor-${idea.key}`}
        />
        <ActionSheet
          visible={menu}
          onClose={() => setMenu(false)}
          title={t('wishes.outdoor.title', { title: idea.title })}
          actions={[
            { key: 'yes', label: t('wishes.outdoor.yes'), icon: OUTDOOR_ICONS.yes, onPress: () => choose(true, t('wishes.outdoor.saidYes')) },
            { key: 'no', label: t('wishes.outdoor.no'), icon: OUTDOOR_ICONS.no, onPress: () => choose(false, t('wishes.outdoor.saidNo')) },
            { key: 'any', label: t('wishes.outdoor.any'), icon: OUTDOOR_ICONS.any, onPress: () => choose(null, t('wishes.outdoor.saidAny')) },
          ]}
        />
        <IconButton
          icon="close-circle-outline"
          onPress={() => void run(() => removeIdea(tripId, idea.key, me))}
          accessibilityLabel={t('wishes.remove', { title: idea.title })}
          testID={`wish-remove-${idea.key}`}
        />
      </View>
    );
  }
  if (row.myPlaceId) {
    const placeId = row.myPlaceId;
    const must = row.mustIds.includes(me);
    return (
      <View style={[styles.row, { gap: spacing.xs }]}>
        <IconButton
          icon={must ? 'star' : 'star-outline'}
          onPress={() =>
            void (async () => {
              try {
                await setWishMust(tripId, placeId, !must, me);
                haptics.selection();
              } catch {
                toast.show(t('wishes.mustNone'), { icon: 'star-outline' });
              }
            })()
          }
          accessibilityLabel={t(must ? 'wishes.mustOff' : 'wishes.mustOn', { title: row.title })}
          testID={`wish-must-${row.key}`}
        />
        <IconButton
          icon="close-circle-outline"
          onPress={() => void run(() => removeWish(tripId, placeId, me))}
          accessibilityLabel={t('wishes.remove', { title: row.title })}
          testID={`wish-remove-${row.key}`}
        />
      </View>
    );
  }
  if (row.myMaybeId) {
    const placeId = row.myMaybeId;
    return (
      <IconButton
        icon="close-circle-outline"
        onPress={() => void run(() => removeMaybe(tripId, placeId, me))}
        accessibilityLabel={t('wishes.remove', { title: row.title })}
        testID={`wish-remove-${row.key}`}
      />
    );
  }
  const { other: idea, place } = row;
  // Une envie ou un lieu d'un autre : copié dans MA liste, jamais écrit dans la sienne.
  const join = idea ? () => joinIdea(tripId, { title: idea.title, outdoor: idea.outdoor }, me) : place ? () => addWish(tripId, { ...place, id: place.placeId }, me) : null;
  if (!join) return null;
  return (
    <Chip
      label={t('wishes.meToo')}
      icon="add"
      onPress={() =>
        void run(async () => {
          await join();
          haptics.success();
          onWished();
        })
      }
      accessibilityLabel={t('wishes.meTooA11y', { title: row.title })}
      testID={`wish-metoo-${idea ? idea.key : row.key}`}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  centered: { alignSelf: 'center' },
});
