import { KIND_ART, type KindDrawing } from '@/data/kindArt';
import { drawingIndex, drawingKey } from '@/domain/kindDrawing';
import type { Place } from '@/domain/places';

/** Dessin BagaGang du genre d'un lieu sans photo, ou `null` (l'icône reste). À toujours marquer « Illustration ». */
export function kindDrawing(place: Pick<Place, 'id' | 'kind' | 'topKind' | 'name'>): KindDrawing | null {
  const key = drawingKey(place);
  const drawings = key ? KIND_ART[key] : undefined;
  return drawings?.length ? drawings[drawingIndex(place.id, drawings.length)] : null;
}
