import type { AvatarDrawing } from '@/domain/avatar';

export interface AvatarPictureProps {
  drawing: AvatarDrawing;
  width: number;
  /** Par défaut : celle qui garde les proportions du dessin. */
  height?: number;
  /** Le dessin change souvent (écran de création) : remplacé sur place, sans clignoter. */
  live?: boolean;
}
