import { useMemo } from 'react';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { useSyncState } from '@/data/syncState';
import { accountGuests, citedPeople, guestAsUser } from '@/domain/expensePeople';
import type { Expense, ID, User } from '@/domain/types';
import { canCountGuests } from '@/services/expenses';

export interface ExpenseContext extends TripContext {
  /** Qui peut payer et partager une dépense : les participants, puis les amis sans l'app. */
  people: User[];
  /** Les amis sans l'app, y compris ceux que seule une dépense cite encore. */
  guestIds: ReadonlySet<ID>;
}

/**
 * Le voyage, vu des écrans de dépenses : les amis sans l'app (personnes prévues) y ont un nom et une couleur,
 * peuvent payer et avoir une part. Pour l'AFFICHAGE seulement : `trip.memberIds` ne change pas.
 */
export function useExpenseContext(): ExpenseContext | null {
  const ctx = useTripContext();
  const tripId = ctx?.tripId;
  const expenses = useRows('expenses', (row) => row.tripId === tripId && row.visibility === 'group', [tripId]);
  const allowed = useSyncState(() => !!tripId && canCountGuests(tripId));
  return useMemo(() => {
    if (!ctx) return null;
    const { choices, known } = accountGuests(ctx.trip, expenses, ctx.members.map((member) => member.name));
    const guests = known.map(guestAsUser);
    return {
      ...ctx,
      usersById: { ...Object.fromEntries(guests.map((guest) => [guest.id, guest])), ...ctx.usersById },
      people: allowed ? [...ctx.members, ...choices.map(guestAsUser)] : ctx.members,
      guestIds: new Set(guests.map((guest) => guest.id)),
    };
  }, [ctx, expenses, allowed]);
}

/** Les mêmes personnes, et celles que cette dépense cite déjà (parties depuis) : la modifier ne les efface pas. */
export function peopleOf(ctx: ExpenseContext, expense?: Expense): User[] {
  if (!expense) return ctx.people;
  const others = [...citedPeople([expense])].filter((id) => !ctx.people.some((person) => person.id === id));
  return [...ctx.people, ...others.map((id) => ctx.usersById[id] ?? guestAsUser({ id, name: '?' }))];
}
