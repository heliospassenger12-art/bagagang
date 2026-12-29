/** Sur téléphone, la photo est réduite par `media.ts` (expo-image-manipulator) : rien à faire ici. */
export interface ShrunkPhoto {
  uri: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export async function shrinkPhoto(uri: string, maxEdge: number, quality: number): Promise<ShrunkPhoto | null> {
  void uri;
  void maxEdge;
  void quality;
  return null;
}
