import { useLocalSearchParams } from 'expo-router';

import { useTripContext } from '@/data/hooks';
import type { ExpenseCategory } from '@/domain/types';
import { TripUnavailable } from '@/features/trip';

import { CATEGORY_ICONS } from './expenseDisplay';
import { ExpenseForm } from './ExpenseForm';

/** Écran « Nouvelle dépense ». `?private=1` (ouvert depuis « Mon budget ») démarre en dépense perso ; `?category=food` choisit la catégorie. */
export default function NewExpenseScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ private?: string; category?: string }>();
  if (!ctx) return <TripUnavailable />;
  const category = Object.keys(CATEGORY_ICONS).find((key) => key === params.category) as ExpenseCategory | undefined;
  // La clé recrée le formulaire si l'on change d'identité (« Je suis… ») : le payeur par défaut suit.
  return <ExpenseForm key={ctx.me.id} ctx={ctx} initialPrivate={params.private === '1'} initialCategory={category} />;
}
