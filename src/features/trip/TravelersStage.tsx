import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { TripContext } from '@/data/hooks';
import { KIDS, PETS, type Companion } from '@/domain/companions';
import { plannedGuestsOf } from '@/domain/plannedGuests';
import { Traveler, TRAVELER_HEIGHT, TRAVELER_WIDTH, type TravelerId } from '@/features/launch/Traveler';
import { t } from '@/i18n';
import { useCompanions, useParty } from '@/services/companions';
import { AvatarPicture, figureOf, Icon, PressableScale, Text, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

import { BabyFigure, PetFigure } from './CompanionFigure';

const LOOKS: readonly TravelerId[] = ['curly', 'hat', 'beard', 'bun'];
/** Un enfant n'a ni barbe ni chapeau de paille. */
const KID_LOOKS: readonly TravelerId[] = ['bun', 'curly'];
/** Au-delà, une dernière case dit « +8 ». */
const MAX_FIGURES = 12;

interface Figure {
  key: string;
  kind: Companion;
  name: string;
  /** L'avatar que cette personne s'est fait. */
  avatar?: string | null;
}

/**
 * Tout le gang, debout côte à côte : les personnes déjà nommées avec leur prénom, puis les autres adultes, les
 * enfants (plus petits) et les animaux.
 */
export function TravelersStage({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me, members } = ctx;
  const { spacing, shadow } = useTheme();
  const { width } = useWindowDimensions();
  const counts = useCompanions(tripId, me.id);
  const party = useParty(trip, me.id);

  const named: Figure[] = [
    ...members.map((one): Figure => ({ key: one.id, kind: 'adult', name: one.name, avatar: one.avatar })),
    ...plannedGuestsOf(trip).map((one): Figure => ({ key: one.id, kind: 'adult', name: one.name })),
  ];
  const more = (kind: Companion, count: number): Figure[] =>
    Array.from({ length: count }, (_, index) => ({ key: `${kind}-${index}`, kind, name: (kind === 'other' && counts.otherName) || t(`trip.companions.one.${kind}`) }));
  const adults = more('adult', Math.max(0, party.adults - named.length));
  // Un ado qui a déjà rejoint est nommé : il n'est pas dessiné deux fois.
  const kids = KIDS.flatMap((kid) => more(kid, counts[kid])).slice(0, party.total - named.length - adults.length);
  const everyone = [...named, ...adults, ...kids, ...PETS.flatMap((pet) => more(pet, counts[pet]))];
  const shown = everyone.length > MAX_FIGURES ? everyone.slice(0, MAX_FIGURES - 1) : everyone;
  const hidden = everyone.length - shown.length;

  const columns = everyone.length > 8 ? 5 : 4;
  const cell = (Math.min(width, 560) - spacing.lg * 2 - spacing.sm * 2) / columns;
  const size = Math.min(cell - 20, everyone.length > 4 ? 38 : 54);
  return (
    // Fond crème de l'illustration, identique en clair et en sombre (comme la valise).
    <View style={[styles.stage, shadow.sm, { paddingVertical: spacing.lg, paddingHorizontal: spacing.sm, rowGap: spacing.md }]} testID="trip-start-people">
      {shown.map((one, index) => {
        const mine = one.key === me.id;
        const person = (
          <>
            <Drawing figure={one} index={index} size={size} />
            <Text variant="footnote" weight="semibold" align="center" numberOfLines={1} style={styles.name}>
              {one.name}
            </Text>
          </>
        );
        return (
          <Animated.View key={one.key} entering={FadeInDown.duration(260)} style={{ width: cell }} accessible={!mine} accessibilityLabel={mine ? undefined : one.name} testID={`stage-${one.key}`}>
            {mine ? (
              // Mon personnage se touche : c'est là qu'on le crée ou qu'on le change.
              <PressableScale onPress={() => router.push('/avatar')} accessibilityRole="button" accessibilityLabel={`${one.name}. ${t(one.avatar ? 'avatar.changeMine' : 'avatar.createMine')}`} style={styles.person} testID="stage-me">
                {person}
                <View style={[styles.brush, { bottom: BRUSH_BOTTOM, left: cell / 2 + size * 0.34 }]}>
                  <Icon name="color-palette" size={14} color={brand.colors.nuit} />
                </View>
              </PressableScale>
            ) : (
              <View style={styles.person}>{person}</View>
            )}
          </Animated.View>
        );
      })}
      {hidden > 0 ? (
        <View style={[styles.person, { width: cell, height: (size / TRAVELER_WIDTH) * TRAVELER_HEIGHT }]} testID="stage-more">
          <Text variant="title" style={styles.name} align="center">{`+${hidden}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** La pastille « palette » se pose à côté des pieds, au-dessus du prénom. */
const BRUSH_BOTTOM = 26;

function Drawing({ figure: { kind, avatar }, index, size }: { figure: Figure; index: number; size: number }) {
  const drawing = figureOf(avatar);
  if (drawing) {
    const height = (size / TRAVELER_WIDTH) * TRAVELER_HEIGHT;
    return (
      // Un bras levé ou une planche dépasse sans pousser les voisins.
      <View style={[styles.avatar, { width: size, height }]}>
        <AvatarPicture drawing={drawing} height={height} width={(height * drawing.view[2]) / drawing.view[3]} />
      </View>
    );
  }
  if (kind === 'adult') return <Traveler id={LOOKS[index % LOOKS.length] as TravelerId} width={size} />;
  if (kind === 'teen' || kind === 'child') return <Traveler id={KID_LOOKS[index % KID_LOOKS.length] as TravelerId} width={size * (kind === 'teen' ? 0.88 : 0.68)} />;
  if (kind === 'baby') return <BabyFigure width={size * 0.95} />;
  return <PetFigure pet={kind} width={size * (kind === 'dog' ? 1.05 : 0.9)} />;
}

const styles = StyleSheet.create({
  stage: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', borderRadius: 24, backgroundColor: brand.colors.creme },
  // Les pieds sur la même ligne, quelle que soit la taille.
  person: { alignItems: 'center', justifyContent: 'flex-end', gap: 6, paddingHorizontal: 2 },
  avatar: { alignItems: 'center', justifyContent: 'flex-end', overflow: 'visible' },
  brush: { position: 'absolute', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: brand.colors.soleil, borderWidth: 2, borderColor: brand.colors.creme },
  name: { alignSelf: 'stretch', color: brand.colors.nuit },
});
