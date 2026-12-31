import type { TopGroup, TopKind } from '@/domain/tops';
import type { IconName } from '@/ui';

export const TOP_ICONS: Record<TopKind, IconName> = {
  mountain: 'triangle-outline',
  nationalpark: 'leaf-outline',
  volcano: 'flame-outline',
  canyon: 'trail-sign-outline',
  cave: 'flashlight-outline',
  glacier: 'snow-outline',
  garden: 'flower-outline',
  beach: 'umbrella-outline',
  island: 'boat-outline',
  lake: 'water-outline',
  waterfall: 'rainy-outline',
  hotspring: 'thermometer-outline',
  hike: 'walk-outline',
  park: 'balloon-outline',
  coaster: 'rocket-outline',
  ski: 'snow-outline',
  train: 'train-outline',
  spa: 'sparkles-outline',
  market: 'basket-outline',
  unesco: 'globe-outline',
  castle: 'flag-outline',
  village: 'home-outline',
  ruins: 'hourglass-outline',
  sacred: 'moon-outline',
  bridge: 'git-commit-outline',
  tower: 'business-outline',
  lighthouse: 'bulb-outline',
  spatown: 'medal-outline',
  city: 'business-outline',
  museum: 'color-palette-outline',
  theatre: 'musical-notes-outline',
  stadium: 'football-outline',
};

export const GROUP_ICONS: Record<TopGroup, IconName> = {
  nature: 'leaf-outline',
  water: 'water-outline',
  fun: 'walk-outline',
  heritage: 'flag-outline',
  city: 'business-outline',
};

/** Lieux naturels ou sportifs où l'on peut se mettre en danger : l'écran renvoie aux consignes sur place. */
export const WILD_KINDS: ReadonlySet<TopKind> = new Set<TopKind>([
  'mountain', 'nationalpark', 'volcano', 'canyon', 'cave', 'glacier', 'beach', 'island', 'lake', 'waterfall', 'hotspring', 'ski',
]);
