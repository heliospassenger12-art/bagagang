import { canView } from '@/domain/permissions';
import type { ID, Montage, Postcard, Trip } from '@/domain/types';
import { t, tn } from '@/i18n';

/**
 * Texte de la confirmation « Supprimer le voyage ». Il cite aussi les cartes postales et les
 * montages vidéo (effacés avec leurs fichiers) et conseille d'enregistrer d'abord dans Photos ce
 * qu'on veut garder. Les nombres donnés ne comptent que ce que `viewerId` voit (`canView`) :
 * jamais une carte ou un montage privé d'un autre participant. `shared` : voyage en ligne à plusieurs.
 */
export function tripDeleteMessage(
  trip: Trip,
  viewerId: ID,
  rows: { postcards: readonly Postcard[]; montages: readonly Montage[]; shared?: boolean },
): string {
  const seen = (list: readonly (Postcard | Montage)[]) =>
    list.filter((row) => row.tripId === trip.id && canView(row, viewerId, trip)).length;
  const postcards = seen(rows.postcards);
  const montages = seen(rows.montages);
  // « 3 cartes postales et 1 montage vidéo » : ce qui risque le plus de manquer après coup.
  const visible = [
    postcards > 0 ? tn('trip.overview.deleteConfirmPostcards', postcards) : null,
    montages > 0 ? tn('trip.overview.deleteConfirmMontages', montages) : null,
  ].filter((part): part is string => part !== null);
  return [
    t('trip.overview.deleteConfirmMessage'),
    ...(visible.length > 0
      ? [t('trip.overview.deleteConfirmVisible', { items: visible.join(t('trip.overview.deleteConfirmAnd')) })]
      : []),
    ...(rows.shared ? [t('trip.overview.deleteConfirmShared')] : []),
    t('trip.overview.deleteConfirmSave'),
  ].join(' ');
}
