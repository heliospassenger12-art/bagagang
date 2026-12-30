import { useLocalSearchParams } from 'expo-router';

import { useRow } from '@/data/db';
import { todayISO, zonedDayOf } from '@/domain/dates';
import { parseRoadCost } from '@/domain/ownWay';
import { canView } from '@/domain/permissions';
import type { ExpenseCategory } from '@/domain/types';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';

import { CATEGORY_ICONS } from './expenseDisplay';
import { ExpenseForm } from './ExpenseForm';
import { useExpenseContext } from './useExpenseContext';

/** Écran « Nouvelle dépense ». `?private=1` (ouvert depuis « Mon budget ») démarre en dépense perso ; `?category=food` choisit la catégorie ;
 * `?road=tolls` (« On se débrouille ») nomme un frais de route commun, en « Transport » ;
 * `?event=<id>` (fiche d'une excursion) reprend son nom et son jour, en « Activités »
 * (et reste perso si l'événement est privé : son nom ne part pas au groupe sans qu'on le choisisse). */
export default function NewExpenseScreen() {
  const ctx = useExpenseContext();
  const params = useLocalSearchParams<{ private?: string; category?: string; event?: string; road?: string }>();
  const event = useRow('planEvents', params.event);
  if (!ctx) return <TripUnavailable />;
  const category = Object.keys(CATEGORY_ICONS).find((key) => key === params.category) as ExpenseCategory | undefined;
  // La clé recrée le formulaire si l'on change d'identité : le payeur par défaut suit.
  // Seulement un événement de CE voyage que la personne voit.
  const known = event && event.tripId === ctx.tripId && canView(event, ctx.me.id, ctx.trip) ? event : null;
  if (known) {
    const from = { title: known.title, date: zonedDayOf(known.startsAt, known.startTimezone) };
    return <ExpenseForm key={ctx.me.id} ctx={ctx} initialCategory="activities" initialPrivate={known.visibility === 'private'} initial={from} />;
  }
  const road = parseRoadCost(params.road);
  if (road) return <ExpenseForm key={ctx.me.id} ctx={ctx} initialCategory="transport" initial={{ title: t(`trip.prep.byCar.costs.${road}`), date: todayISO() }} />;
  return <ExpenseForm key={ctx.me.id} ctx={ctx} initialPrivate={params.private === '1'} initialCategory={category} />;
}
