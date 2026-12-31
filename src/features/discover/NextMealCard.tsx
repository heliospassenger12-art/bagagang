import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ALL_CATALOG_PLACES } from '@/data/catalog';
import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { applyBudget } from '@/domain/budget';
import { formatTime } from '@/domain/dates';
import { startTimeKnown } from '@/domain/eventTime';
import { profilesForViewer } from '@/domain/interests';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { withProfileThemes } from '@/domain/profile';
import { DEFAULT_DURATION_BY_KIND, isMealAnchor, localHour, mealMoment, mealSuggestions, nextMealStart } from '@/domain/places';
import type { PlanEvent } from '@/domain/types';
import { ForWhomSheet, useTogether } from '@/features/common/SaveFor';
import { errorMessage } from '@/features/common/errorMessage';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { t } from '@/i18n';
import { addPlaceToProgram } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { Card, Divider, Icon, Text, useTheme, useToast } from '@/ui';

import { placePath } from './discoverDisplay';
import { starsLegend } from './EscaleStars';
import { MealRow } from './MealRow';
import { useTripBudget } from './useTripBudget';

export interface NextMealCardProps {
  ctx: TripContext;
  event: PlanEvent;
}

/**
 * « Où manger ensuite ? » sous une activité du programme placée sur la carte : 3 adresses du catalogue
 * Escale, proches et les mieux notées, au goût de la personne et du groupe. Un toucher ajoute le repas
 * au programme juste après l'activité ; à plusieurs, on demande d'abord « Juste moi » ou « Tout le gang ».
 */
export function NextMealCard({ ctx, event }: NextMealCardProps) {
  const { tripId, trip, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const [added, setAdded] = useState<string[]>([]);
  const together = useTogether(trip, me.id);
  const [asking, setAsking] = useState<number | null>(null);
  const [now] = useState(() => Date.now());
  const storedRows = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const profile = useMyProfile(me.id);
  const rows = withProfileThemes(storedRows, tripId, me.id, profile, profile?.updatedAt ?? trip.createdAt);

  const start = nextMealStart(event);
  const tz = event.endTimezone ?? event.startTimezone;
  const moment = mealMoment(localHour(start, tz));
  const time = formatTime(start, tz);
  // Heure de l'activité inconnue : celle du repas serait inventée.
  const anchored = isMealAnchor(event) && startTimeKnown(event);
  const latitude = event.latitude ?? null;
  const longitude = event.longitude ?? null;
  // Calcul léger (quelques dizaines de lieux) : refait à chaque affichage, sans mémoïsation manuelle.
  const budgetLevelsForMe = useTripBudget(ctx).levels;
  // Budget : une adresse plus chère que le repère du budget n'est pas proposée ici.
  const meals = applyBudget(
    anchored && latitude !== null && longitude !== null
      ? mealSuggestions({ latitude, longitude }, ALL_CATALOG_PLACES, profilesForViewer(rows, trip, me.id), moment, 8)
      : [],
    budgetLevelsForMe,
    false,
  ).list.slice(0, 3);

  // Repas déjà passé : rien à proposer.
  if (meals.length === 0 || Date.parse(start) < now) return null;
  const legend = starsLegend(meals.map((meal) => meal.place));

  const add = async (index: number, share: ShareSettings = PRIVATE) => {
    const { place } = meals[index];
    try {
      await addPlaceToProgram(
        tripId,
        place,
        { startsAt: start, durationMin: DEFAULT_DURATION_BY_KIND[place.kind], share },
        me.id,
      );
      haptics.success();
      setAdded((list) => [...list, place.id]);
      toast.show(t('discover.meal.added', { name: place.name, time }), { tone: 'success', icon: 'restaurant' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <View style={{ gap: spacing.sm }} testID="next-meal-card">
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Icon name={moment === 'snack' ? 'ice-cream-outline' : 'restaurant-outline'} size={20} tone="accent" />
          <Text variant="headline">{moment === 'snack' ? t('discover.meal.titleSnack') : t('discover.meal.title')}</Text>
        </View>
        <Text variant="footnote" tone="secondary">
          {`${t(`discover.meal.${moment}`, { time })} · ${t('discover.meal.hint', { place: event.title })}`}
        </Text>
      </View>
      <Card padding="sm">
        {meals.map((meal, index) => (
          <View key={meal.place.id}>
            {index > 0 ? <Divider /> : null}
            <MealRow
              ranked={meal}
              onOpen={() => router.push(placePath(tripId, meal.place.id))}
              actionLabel={t('discover.meal.add', { time })}
              actionA11y={t('discover.meal.addA11y', { name: meal.place.name, time })}
              onAction={() => (together ? setAsking(index) : void add(index))}
              done={added.includes(meal.place.id)}
              testID={`next-meal-${index}`}
            />
          </View>
        ))}
      </Card>
      {legend ? (
        <Text variant="caption" tone="tertiary">
          {legend}
        </Text>
      ) : null}
      <ForWhomSheet
        visible={asking !== null}
        title={t('discover.meal.add', { time })}
        onClose={() => setAsking(null)}
        onAnswer={(share) => asking !== null && void add(asking, share)}
      />
    </View>
  );
}
