import { useLocalSearchParams } from 'expo-router';

import { useRow } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { zonedDayOf } from '@/domain/dates';
import { canView } from '@/domain/permissions';
import type { ExpenseCategory } from '@/domain/types';
import { TripUnavailable } from '@/features/trip';

import { CATEGORY_ICONS } from './expenseDisplay';
import { ExpenseForm } from './ExpenseForm';

/** Écran « Nouvelle dépense ». `?private=1` (ouvert depuis « Mon budget ») démarre en dépense perso ; `?category=food` choisit la catégorie ;
 * `?event=<id>` (fiche d'une excursion) reprend son nom et son jour, en « Activités »
 * (et reste perso si l'événement est privé : son nom ne part pas au groupe sans qu'on le choisisse). */
export default function NewExpenseScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ private?: string; category?: string; event?: string }>();
  const event = useRow('planEvents', params.event);
  if (!ctx) return <TripUnavailable />;
  const category = Object.keys(CATEGORY_ICONS).find((key) => key === params.category) as ExpenseCategory | undefined;
  // La clé recrée le formulaire si l'on change d'identité (« Je suis… ») : le payeur par défaut suit.
  // Seulement un événement de CE voyage que la personne voit.
  const known = event && event.tripId === ctx.tripId && canView(event, ctx.me.id, ctx.trip) ? event : null;
  if (known) {
    const from = { title: known.title, date: zonedDayOf(known.startsAt, known.startTimezone) };
    return <ExpenseForm key={ctx.me.id} ctx={ctx} initialCategory="activities" initialPrivate={known.visibility === 'private'} initial={from} />;
  }
  return <ExpenseForm key={ctx.me.id} ctx={ctx} initialPrivate={params.private === '1'} initialCategory={category} />;
}
