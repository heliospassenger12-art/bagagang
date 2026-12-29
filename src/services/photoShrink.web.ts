import type { ShrunkPhoto } from './photoShrink';

export type { ShrunkPhoto };

/**
 * Navigateur : redessine la photo en JPEG, plus grand côté limité. Elle prend dix fois moins de place, et la copie ne
 * contient plus le lieu ni l'appareil (EXIF). `null` si le navigateur n'y arrive pas : on garde l'original.
 */
export async function shrinkPhoto(uri: string, maxEdge: number, quality: number): Promise<ShrunkPhoto | null> {
  const image = new Image();
  image.src = uri;
  try {
    await image.decode();
  } catch {
    return null;
  }
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const brush = canvas.getContext('2d');
  if (!brush || canvas.width === 0 || canvas.height === 0) return null;
  // Une image transparente (capture, autocollant) aurait sinon un fond noir en JPEG.
  brush.fillStyle = 'white';
  brush.fillRect(0, 0, canvas.width, canvas.height);
  brush.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  const shrunk = blob && { uri: URL.createObjectURL(blob), width: canvas.width, height: canvas.height, sizeBytes: blob.size };
  // Safari garde longtemps la mémoire d'un grand canvas.
  canvas.width = 0;
  canvas.height = 0;
  return shrunk;
}
