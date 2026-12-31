/**
 * Affichage des sous-groupes et des programmes : couleurs (via les tons du thème, donc justes en
 * clair comme en sombre), libellés, et lecture des sous-groupes d'un voyage.
 */
import { useMemo } from 'react';

import { useRows } from '@/data/db';
import { useCurrentUserId } from '@/data/session';
import { visibleSubgroups, type ProgramFilter } from '@/domain/subgroups';
import type { ID, Subgroup, SubgroupColor, User } from '@/domain/types';
import { t } from '@/i18n';
import type { Tone } from '@/ui';

const TONES: Record<SubgroupColor, Tone> = {
  coral: 'accent',
  violet: 'private',
  green: 'success',
  amber: 'warning',
  blue: 'primary',
};

/** Ton du thème d'un sous-groupe. */
export function subgroupTone(color: SubgroupColor): Tone {
  return TONES[color] ?? 'primary';
}

/**
 * Sous-groupes du voyage que l'identité affichée a le droit de voir (créés par elle ou dont elle est
 * membre, `canSeeSubgroup`), par ordre alphabétique. Partout (feuille Sous-groupes, filtres,
 * « Qui y va ? », fiche, Planning, Itinéraire), seuls ceux-là sont affichés et utilisés.
 */
export function useSubgroups(tripId: ID): Subgroup[] {
  const meId = useCurrentUserId();
  const rows = useRows('subgroups', (group) => group.tripId === tripId, [tripId]);
  return useMemo(
    () => (meId ? visibleSubgroups(rows, meId) : []).sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    [rows, meId],
  );
}

/** « Camille, Léa et Malik ». */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${t('planning.attendees.and')} ${names[names.length - 1]}`;
}

/** Prénoms de participants, dans l'ordre donné, moi en dernier : « Camille et moi » ; seul : « Moi ». */
export function peopleNames(ids: readonly ID[], usersById: Record<ID, User>, meId: ID): string[] {
  const others = ids.filter((id) => id !== meId).map((id) => usersById[id]?.name ?? '?');
  if (!ids.includes(meId)) return others;
  return [...others, t(others.length > 0 ? 'planning.attendees.andMe' : 'planning.attendees.me')];
}

/** Libellé court d'un filtre de programme. */
export function programLabel(filter: ProgramFilter, subgroups: readonly Subgroup[]): string {
  if (filter.kind === 'all') return t('planning.program.all');
  if (filter.kind === 'mine') return t('planning.program.mine');
  return subgroups.find((group) => group.id === filter.subgroupId)?.name ?? t('planning.program.all');
}
