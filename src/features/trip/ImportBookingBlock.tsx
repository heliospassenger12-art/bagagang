import { useState } from 'react';

import { parseISODate } from '@/domain/dates';
import { useDateScope } from '@/ui';

import { ImportBookingCard } from './ImportBookingCard';
import { ImportBookingSheet } from './ImportBookingSheet';
import { formPatchFrom, type PendingImport } from './importBookingModel';
import type { TripFormValues } from './tripFormModel';

export interface ImportBookingBlockProps {
  values: TripFormValues;
  fill: (changes: Partial<TripFormValues>) => void;
  pending: PendingImport | null;
  onChange: (pending: PendingImport | null) => void;
  /** Ouvre la fenêtre d'emblée (« J'ai déjà réservé » de l'accueil). */
  autoOpen?: boolean;
}

/** « Déjà réservé ? Importer » dans « Nouveau voyage » : le bouton (ou le résumé) et sa fenêtre. */
export function ImportBookingBlock({ values, fill, pending, onChange, autoOpen = false }: ImportBookingBlockProps) {
  const [open, setOpen] = useState(autoOpen);
  // Les calendriers de la fenêtre repartent des dates du voyage en cours de création.
  useDateScope('new-trip', values.startDate ? parseISODate(values.startDate) : null);
  // Nouvelle `key` à chaque ouverture : la fenêtre repart de l'import déjà validé.
  const [opening, setOpening] = useState(0);
  const show = () => {
    setOpening((count) => count + 1);
    setOpen(true);
  };
  return (
    <>
      <ImportBookingCard
        pending={pending}
        onOpen={show}
        onRemove={() => onChange(null)}
      />
      <ImportBookingSheet
        key={opening}
        visible={open}
        initial={pending}
        tripCurrency={values.baseCurrency}
        onClose={() => setOpen(false)}
        onUse={(next) => {
          fill(formPatchFrom(next, values));
          onChange(next);
          setOpen(false);
        }}
      />
    </>
  );
}
