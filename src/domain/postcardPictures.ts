/** GÉNÉRÉ par `docs/autocollants/decouper.py` : ne pas modifier à la main. */

/** Autocollants illustrés de BagaGang : largeur divisée par hauteur. */
export const PICTURE_STICKERS = {
  crew: 1.252,
  selfie: 1.212,
  writer: 1.301,
  mailer: 1.098,
  photographer: 0.736,
  filmmaker: 1.074,
  paperPlane: 1.376,
  trunk: 1.133,
  instant: 1.056,
  snapshots: 1.21,
  scrapbook: 1.293,
  worldGlobe: 0.986,
  parasol: 1.063,
  sunsetIsle: 1.135,
  chalet: 1.28,
  beacon: 0.988,
  scooter: 1.147,
  van: 1.322,
  hotAir: 1.09,
  regatta: 1.054,
  cones: 0.884,
  pizza: 1.131,
  campfire: 1.25,
  clapper: 1.056,
} as const;

export type PictureStickerId = keyof typeof PICTURE_STICKERS;

/** Dans l'ordre du choix des autocollants. */
export const PICTURE_STICKER_IDS = Object.keys(PICTURE_STICKERS) as [PictureStickerId, ...PictureStickerId[]];

export function isPictureSticker(id: string): id is PictureStickerId {
  return id in PICTURE_STICKERS;
}
