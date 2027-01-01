import { zonedDayOf } from '@/domain/dates';
import { isTransport, type GeoPoint } from '@/domain/itinerary';
import type { ID, PlanEvent } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { updatePlanEvent } from '@/services/planning';
import { useToast } from '@/ui';

import { PointChooser } from './PointChooser';

export interface StepPointChooserProps {
  /** Étape à placer. `null` tant qu'aucune n'est choisie. */
  event: PlanEvent | null;
  /** Quel point : le lieu (ou le départ d'un transport), ou l'arrivée. */
  which: 'start' | 'end';
  visible: boolean;
  onClose: () => void;
  /** Identité qui agit : le service revérifie qu'elle est bien propriétaire de l'étape. */
  actorId: ID;
  around: GeoPoint | null;
  /** L'écran montre `AddressNote` à côté de son bouton (voir `PointChooser`). */
  noted?: boolean;
}

/**
 * « Placer sur la carte » pour une étape DÉJÀ enregistrée (itinéraire, fiche d'événement) :
 * le point choisi est écrit tout de suite par le service du planning.
 */
export function StepPointChooser({ event, which, visible, onClose, actorId, around, noted }: StepPointChooserProps) {
  const toast = useToast();
  const transport = event ? isTransport(event.type) : false;
  const current: GeoPoint | null = !event
    ? null
    : which === 'end'
      ? typeof event.endLatitude === 'number' && typeof event.endLongitude === 'number'
        ? { latitude: event.endLatitude, longitude: event.endLongitude }
        : null
      : typeof event.latitude === 'number' && typeof event.longitude === 'number'
        ? { latitude: event.latitude, longitude: event.longitude }
        : null;

  const save = async (point: GeoPoint | null) => {
    if (!event) return;
    const latitude = point ? point.latitude : null;
    const longitude = point ? point.longitude : null;
    try {
      await updatePlanEvent(
        event.id,
        which === 'end' ? { endLatitude: latitude, endLongitude: longitude } : { latitude, longitude },
        actorId,
      );
      toast.show(point ? t('itinerary.step.placedToast') : t('itinerary.point.removed'), {
        tone: 'success',
        icon: point ? 'location' : undefined,
      });
    } catch (error) {
      toast.show(
        errorMessage(error, { forbidden: t('itinerary.step.forbidden'), invalid: t('itinerary.point.saveFailed') }),
        { tone: 'danger' },
      );
    }
  };

  return (
    <PointChooser
      visible={visible && !!event}
      onClose={onClose}
      title={
        which === 'end'
          ? t('itinerary.picker.titleEnd')
          : transport
            ? t('itinerary.picker.titleStart')
            : t('itinerary.picker.title')
      }
      value={current}
      placeText={event ? (which === 'end' ? event.endLocation : event.location) : ''}
      around={around}
      day={event ? zonedDayOf(event.startsAt, event.startTimezone) : null}
      stepId={event?.type === 'lodging' ? event.id : null}
      noted={noted}
      onChange={(point) => void save(point)}
    />
  );
}
