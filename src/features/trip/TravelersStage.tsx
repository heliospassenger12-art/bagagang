import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import type { TripContext } from '@/data/hooks';
import { readAvatar } from '@/domain/avatar';
import { gangPeople, isPet, PETS, type Companion } from '@/domain/companions';
import { plannedGuestsOf } from '@/domain/plannedGuests';
import { t } from '@/i18n';
import { useCompanions, useParty } from '@/services/companions';
import { AvatarPicture, figureOf, Icon, PressableScale, Text, useTheme } from '@/ui';
import { brand } from '@/ui/brand';
import { GANG_PICTURES, type GangPicture } from '@/ui/gangPictures';

import { createArrivals, pictureOf } from './arrivals';
import { PawFigure } from './CompanionFigure';
import { GangFigure, Waiting } from './GangFigure';
import { MAX_FIGURES, NAME_HEIGHT, stageLayout } from './stageLayout';

/** Une patte (« Autre » animal) : sa hauteur, celle d'un adulte valant 1. */
const PAW_TALL = 0.3;
/** Personne n'est plus petit que cela, même au milieu de douze. */
const LEAST_HEIGHT = 36;
/** À l'ouverture, les avatars entrent l'un après l'autre. */
const FIRST_MS = 350;
const BETWEEN_MS = 280;
const LAST_MS = 1700;
/** Les avatars déjà entrés dans ce voyage : revenir sur la page ne rejoue rien, changer d'avatar si. */
const entered = new Set<string>();

interface Figure {
  key: string;
  kind: Companion;
  /** Le combientième de sa sorte, pour que deux voisins ne se ressemblent pas. */
  rank: number;
  name: string;
  /** À mobilité réduite : son dessin est en fauteuil, ou dans une poussette adaptée. */
  seated?: boolean;
  /** L'avatar que cette personne s'est fait. */
  avatar?: string | null;
}

/**
 * Tout le gang, debout côte à côte : les personnes déjà nommées avec leur prénom, puis les autres adultes, les
 * enfants et les animaux. Chacun est un voyageur illustré, dans le style des pochettes (jamais de bonhomme bâton : le
 * propriétaire n'en veut plus), sauf qui s'est fait un avatar. Un nouveau venu fait son entrée, chaque fois autrement ; un
 * avatar aussi, la première fois qu'on le voit ici.
 */
export function TravelersStage({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me, members } = ctx;
  const { spacing, shadow } = useTheme();
  const { width: screen } = useWindowDimensions();
  const counts = useCompanions(tripId, me.id);
  const party = useParty(trip, me.id);

  const people = gangPeople([...members, ...plannedGuestsOf(trip)], counts, party).map(
    (one): Figure => ({ ...one, name: one.name || t(`trip.companions.one.${one.kind}`), avatar: members.find(({ id }) => id === one.key)?.avatar, seated: counts.reduced?.includes(one.key) }),
  );
  const more = (kind: Companion, count: number): Figure[] =>
    Array.from({ length: count }, (_, index) => ({ key: `${kind}-${index}`, kind, rank: index, name: (kind === 'other' && counts.otherName) || t(`trip.companions.one.${kind}`) }));
  const everyone = [...people, ...PETS.flatMap((pet) => more(pet, counts[pet]))];
  const shown = everyone.length > MAX_FIGURES ? everyone.slice(0, MAX_FIGURES - 1) : everyone;
  const hidden = everyone.length - shown.length;

  const width = Math.min(screen, 560) - spacing.lg * 2;
  const { height, tall, cell, slots } = stageLayout(shown.length + (hidden > 0 ? 1 : 0), width);

  // Les dessins déjà là à l'ouverture ne font pas d'entrée, les avatars si (une fois) ; « Réduire les animations » non plus.
  const calm = useReducedMotion();
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOpened(true), 350);
    return () => clearTimeout(timer);
  }, []);
  const [nextArrival] = useState(createArrivals);
  const bump = useSharedValue(0);
  const onLand = useCallback(() => bump.set(withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 170 }))), [bump]);
  const next = (['adult', 'child', 'teen'] as const).map((kind) => GANG_PICTURES[pictureOf(kind, everyone.filter((one) => one.kind === kind).length) ?? 'adultHat'] as GangPicture);
  const lastSlot = slots.at(-1);
  const focused = useIsFocused();
  const drawn = shown.filter((one) => one.avatar);
  return (
    // Fond crème de l'illustration, identique en clair et en sombre (comme la valise).
    <View style={[styles.stage, shadow.sm, { width, height }]} testID="trip-start-people">
      {shown.map((one, index) => (
        <Someone
          // Un avatar changé fait son entrée à son tour ; quelqu'un que l'on vient de cocher revient en fauteuil.
          key={`${one.key} ${one.avatar ?? ''} ${one.seated && !one.avatar ? 'assis' : ''}`}
          figure={one}
          mine={one.key === me.id}
          slot={slots[index] ?? { x: 0, y: 0 }}
          cell={cell}
          tall={tall}
          stage={width}
          arrive={(opened || one.avatar) && !calm ? nextArrival : null}
          mark={`${tripId} ${one.key} ${one.avatar ?? ''}`}
          turn={focused ? Math.min(LAST_MS, FIRST_MS + Math.max(0, drawn.indexOf(one)) * BETWEEN_MS) : null}
          bump={bump}
          onLand={onLand}
        />
      ))}
      {Platform.OS === 'web' && opened && !calm ? <Waiting pictures={next} /> : null}
      {hidden > 0 && lastSlot ? (
        <View style={[styles.more, { left: lastSlot.x, top: lastSlot.y, width: cell, height: tall }]} testID="stage-more">
          <Text variant="title" style={styles.name} align="center">{`+${hidden}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

interface SomeoneProps extends Pick<Parameters<typeof GangFigure>[0], 'slot' | 'cell' | 'tall' | 'stage' | 'bump' | 'onLand'> {
  figure: Figure;
  mine: boolean;
  arrive: ReturnType<typeof createArrivals> | null;
  /** Ce qui dit qu'un avatar est déjà entré. */
  mark: string;
  /** Un avatar attend son tour (ms), et que la page soit devant (`null` : on est sur une autre). */
  turn: number | null;
}

function Someone({ figure: { key, kind, rank, name, avatar, seated }, mine, arrive, mark, turn, cell, tall, ...stage }: SomeoneProps) {
  const drawing = figureOf(avatar);
  const as = !drawing ? null : readAvatar(avatar)?.stance === 'wheelchair' ? ('wheelchair' as const) : ('avatar' as const);
  const [arrival] = useState(() => (as && entered.has(mark) ? null : (arrive?.(as ?? (seated && kind !== 'baby' ? 'seated' : kind)) ?? null)));
  const [here, setHere] = useState(as === null || arrival === null);
  useEffect(() => {
    if (here || turn === null) return undefined;
    const timer = setTimeout(() => {
      entered.add(mark);
      setHere(true);
    }, turn);
    return () => clearTimeout(timer);
  }, [here, mark, turn]);
  const id = drawing ? null : pictureOf(kind, rank, name);
  const own: GangPicture | null = id ? GANG_PICTURES[id] : null;
  const art = seated && own?.sit ? own.sit : own;
  const share = drawing ? 1 : (art?.tall ?? PAW_TALL);
  const height = Math.max(LEAST_HEIGHT, tall * share);
  const width = height * (drawing ? drawing.view[2] / drawing.view[3] : (art?.ratio ?? 1));

  const drawn = drawing ? <AvatarPicture drawing={drawing} height={height} width={width} /> : <PawFigure width={width} />;
  const label = (
    <Text variant="footnote" weight="semibold" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.1} style={styles.name}>
      {name}
    </Text>
  );
  if (!here) return null;
  const called = seated ? t('trip.companions.seated', { name }) : name;
  return (
    <GangFigure {...stage} width={width} height={height} cell={cell} tall={tall} arrival={arrival} art={art} avatar={as && avatar ? { recipe: avatar, as } : null} seated={seated === true && !drawing} flip={kind === 'adult' && rank % 14 > 6} runs={isPet(kind)} drawing={drawn} unit={height / share} accessible={!mine} label={called} testID={`stage-${key}`}>
      {mine ? (
        // Mon personnage se touche : c'est là qu'on le crée ou qu'on le change.
        <PressableScale onPress={() => router.push('/avatar')} accessibilityRole="button" accessibilityLabel={`${called}. ${t(avatar ? 'avatar.changeMine' : 'avatar.createMine')}`} style={styles.touch} testID="stage-me">
          <View style={[styles.brush, { top: tall - 26, left: cell / 2 + tall * 0.12 }]}>
            <Icon name="color-palette" size={14} color={brand.colors.nuit} />
          </View>
          {label}
        </PressableScale>
      ) : (
        <View style={styles.touch}>{label}</View>
      )}
    </GangFigure>
  );
}

const styles = StyleSheet.create({
  // Rien n'est coupé : un nouveau venu tombe du haut de l'écran ou arrive par le côté.
  stage: { alignSelf: 'center', borderRadius: 24, backgroundColor: brand.colors.creme, overflow: 'visible' },
  more: { position: 'absolute', justifyContent: 'center' },
  touch: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'flex-end' },
  brush: { position: 'absolute', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: brand.colors.soleil, borderWidth: 2, borderColor: brand.colors.creme },
  name: { height: NAME_HEIGHT - 4, marginHorizontal: -4, color: brand.colors.nuit },
});
