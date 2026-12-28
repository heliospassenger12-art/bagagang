import type { ImageSourcePropType } from 'react-native';

import type { PictureStickerId } from '@/domain/postcardPictures';

/** GÉNÉRÉ par `docs/autocollants/decouper.py` : ne pas modifier à la main. */

/** Les dessins des autocollants illustrés : sur les cartes postales, et pour égayer les pages de souvenirs. */
export const STICKER_PICTURES: Record<PictureStickerId, ImageSourcePropType> = {
  crew: require('@/assets/images/stickers/crew.webp'),
  selfie: require('@/assets/images/stickers/selfie.webp'),
  writer: require('@/assets/images/stickers/writer.webp'),
  mailer: require('@/assets/images/stickers/mailer.webp'),
  photographer: require('@/assets/images/stickers/photographer.webp'),
  filmmaker: require('@/assets/images/stickers/filmmaker.webp'),
  paperPlane: require('@/assets/images/stickers/paperPlane.webp'),
  trunk: require('@/assets/images/stickers/trunk.webp'),
  instant: require('@/assets/images/stickers/instant.webp'),
  snapshots: require('@/assets/images/stickers/snapshots.webp'),
  scrapbook: require('@/assets/images/stickers/scrapbook.webp'),
  worldGlobe: require('@/assets/images/stickers/worldGlobe.webp'),
  parasol: require('@/assets/images/stickers/parasol.webp'),
  sunsetIsle: require('@/assets/images/stickers/sunsetIsle.webp'),
  chalet: require('@/assets/images/stickers/chalet.webp'),
  beacon: require('@/assets/images/stickers/beacon.webp'),
  scooter: require('@/assets/images/stickers/scooter.webp'),
  van: require('@/assets/images/stickers/van.webp'),
  hotAir: require('@/assets/images/stickers/hotAir.webp'),
  regatta: require('@/assets/images/stickers/regatta.webp'),
  cones: require('@/assets/images/stickers/cones.webp'),
  pizza: require('@/assets/images/stickers/pizza.webp'),
  campfire: require('@/assets/images/stickers/campfire.webp'),
  clapper: require('@/assets/images/stickers/clapper.webp'),
};
