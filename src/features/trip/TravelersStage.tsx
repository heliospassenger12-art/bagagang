import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Traveler, TRAVELER_HEIGHT, TRAVELER_WIDTH, type TravelerId } from '@/features/launch/Traveler';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

export interface StagePerson {
  key: string;
  name: string;
  /** Absent : la personne reste (soi-même, un vrai participant, quelqu'un cité dans les comptes). */
  onRemove?: () => void;
  testID: string;
}

const LOOKS: readonly TravelerId[] = ['curly', 'hat', 'beard', 'bun'];

/** Les voyageurs de BagaGang, debout côte à côte : un personnage par personne du voyage, avec son prénom. */
export function TravelersStage({ people }: { people: readonly StagePerson[] }) {
  const { spacing, shadow } = useTheme();
  const { width } = useWindowDimensions();
  const columns = people.length > 8 ? 5 : 4;
  const cell = (Math.min(width, 560) - spacing.lg * 2 - spacing.sm * 2) / columns;
  const figure = Math.min(cell - 20, people.length > 4 ? 38 : 54);
  return (
    // Fond crème de l'illustration, identique en clair et en sombre (comme la valise).
    <View style={[styles.stage, shadow.sm, { paddingVertical: spacing.lg, paddingHorizontal: spacing.sm, rowGap: spacing.md }]} testID="trip-start-people">
      {people.map((person, index) => {
        const body = (
          <>
            <View style={{ width: figure, height: (figure / TRAVELER_WIDTH) * TRAVELER_HEIGHT }}>
              <Traveler id={LOOKS[index % LOOKS.length] as TravelerId} width={figure} />
              {person.onRemove ? (
                <View style={styles.cross}>
                  <Icon name="close" size={13} color={brand.colors.sable} />
                </View>
              ) : null}
            </View>
            <Text variant="footnote" weight="semibold" align="center" numberOfLines={1} style={styles.name}>
              {person.name}
            </Text>
          </>
        );
        return (
          <Animated.View key={person.key} entering={FadeInDown.duration(260)} style={{ width: cell }}>
            {person.onRemove ? (
              <PressableScale
                onPress={person.onRemove}
                accessibilityRole="button"
                accessibilityLabel={t('trip.start.remove', { name: person.name })}
                style={styles.person}
                testID={person.testID}>
                {body}
              </PressableScale>
            ) : (
              <View accessible accessibilityLabel={person.name} style={styles.person} testID={person.testID}>
                {body}
              </View>
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', borderRadius: 24, backgroundColor: brand.colors.creme },
  person: { alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  name: { alignSelf: 'stretch', color: brand.colors.nuit },
  cross: {
    position: 'absolute',
    top: 0,
    right: -14,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.colors.lagonDeep,
  },
});
