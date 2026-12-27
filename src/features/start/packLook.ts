import type { ImageSourcePropType } from 'react-native';

import type { IconName } from '@/ui';
import { brand } from '@/ui/brand';

import type { StartWay } from './startPaths';

export interface PackLook {
  /** Le décor imprimé, et les voyageurs détachés devant lui (ils bougent un peu moins vite : on sent la profondeur). */
  scene: ImageSourcePropType;
  people: ImageSourcePropType;
  /** Le même décor cassé en éclats (`docs/pochettes/eclats.py`) : ils volent quand la pochette explose. */
  shards: ImageSourcePropType;
  /** Largeur des voyageurs, en part de celle de la pochette ; `drop` : de combien ils dépassent en bas (négatif : au-dessus). */
  peopleSize: { width: number; ratio: number; drop: number };
  /** Le cadre, du clair au profond. */
  frame: readonly [string, string, string];
  /** Fond de l'écran, du haut vers le bas. */
  sky: readonly [string, string, string];
  /** Couleur des textes posés sur ce fond, et du bouton. */
  ink: string;
  button: { back: string; ink: string };
  /** Ce qui nous arrive dessus quand elle explose. */
  inside: readonly { icon: IconName; back: string; ink: string }[];
}

const { colors, packs } = brand;
const coral = { back: colors.corail, ink: colors.sable };
const lagoon = { back: colors.lagon, ink: colors.sable };
const sun = { back: colors.soleil, ink: colors.nuit };
const sand = { back: colors.sable, ink: colors.corail };

export const PACKS: Record<StartWay, PackLook> = {
  organize: {
    scene: require('@/assets/images/start/organize-fond.webp'),
    people: require('@/assets/images/start/organize-gens.webp'),
    shards: require('@/assets/images/start/organize-eclats.webp'),
    peopleSize: { width: 1.08, ratio: 699 / 800, drop: 0.035 },
    frame: [packs.coralLight, colors.corail, packs.coralDeep],
    sky: [packs.dawnTop, packs.dawnMiddle, packs.dawnBottom],
    ink: colors.nuit,
    button: { back: colors.nuit, ink: colors.sable },
    inside: [
      { icon: 'calendar', ...sun },
      { icon: 'people', ...lagoon },
      { icon: 'wallet', ...sand },
      { icon: 'map', ...coral },
      { icon: 'bed', ...sun },
      { icon: 'sunny', ...lagoon },
    ],
  },
  import: {
    scene: require('@/assets/images/start/import-fond.webp'),
    people: require('@/assets/images/start/import-gens.webp'),
    shards: require('@/assets/images/start/import-eclats.webp'),
    peopleSize: { width: 0.98, ratio: 895 / 800, drop: 0.03 },
    frame: [packs.lagoonLight, colors.lagon, colors.lagonDeep],
    sky: [packs.dayTop, colors.lagon, colors.lagonDeep],
    ink: colors.sable,
    button: { back: colors.soleil, ink: colors.nuit },
    inside: [
      { icon: 'airplane', ...sand },
      { icon: 'train', ...sun },
      { icon: 'bed', ...coral },
      { icon: 'boat', ...sand },
      { icon: 'ticket', ...sun },
      { icon: 'car', ...coral },
    ],
  },
  ideas: {
    scene: require('@/assets/images/start/ideas-fond.webp'),
    people: require('@/assets/images/start/ideas-gens.webp'),
    shards: require('@/assets/images/start/ideas-eclats.webp'),
    peopleSize: { width: 0.98, ratio: 741 / 800, drop: -0.17 },
    frame: [packs.nightLight, brand.people.navy, packs.nightDeep],
    sky: [colors.nuit, packs.nightMiddle, brand.people.navy],
    ink: colors.sable,
    button: { back: colors.corail, ink: colors.sable },
    inside: [
      { icon: 'heart', ...coral },
      { icon: 'sunny', ...sun },
      { icon: 'restaurant', ...lagoon },
      { icon: 'earth', ...sand },
      { icon: 'camera', ...coral },
      { icon: 'boat', ...sun },
    ],
  },
  future: {
    scene: require('@/assets/images/start/future-fond.webp'),
    people: require('@/assets/images/start/future-gens.webp'),
    shards: require('@/assets/images/start/future-eclats.webp'),
    peopleSize: { width: 1.06, ratio: 621 / 800, drop: 0.03 },
    frame: [packs.dawnTop, colors.soleil, packs.sunDeep],
    sky: [colors.corail, packs.coralLight, packs.dawnMiddle],
    ink: colors.nuit,
    button: { back: colors.nuit, ink: colors.sable },
    inside: [
      { icon: 'calendar', ...lagoon },
      { icon: 'airplane', ...sand },
      { icon: 'sunny', ...sun },
      { icon: 'map', ...lagoon },
      { icon: 'people', ...sand },
      { icon: 'ticket', ...sun },
    ],
  },
  past: {
    scene: require('@/assets/images/start/past-fond.webp'),
    people: require('@/assets/images/start/past-gens.webp'),
    shards: require('@/assets/images/start/past-eclats.webp'),
    peopleSize: { width: 1.08, ratio: 470 / 800, drop: 0.03 },
    frame: [colors.creme, packs.sandLight, packs.sandDeep],
    sky: [colors.creme, packs.sandLight, brand.people.khaki],
    ink: colors.nuit,
    button: { back: colors.lagon, ink: colors.sable },
    inside: [
      { icon: 'camera', ...lagoon },
      { icon: 'heart', ...coral },
      { icon: 'image', ...sun },
      { icon: 'earth', ...lagoon },
      { icon: 'film', ...coral },
      { icon: 'star', ...sun },
    ],
  },
};
