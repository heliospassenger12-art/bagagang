/**
 * Couleurs du dessin de l'avatar. Elles font partie du DESSIN (comme celles d'une carte postale) : les mêmes en clair et en sombre.
 */
import { mixHex } from '../postcardPalette';
import type { AvatarLook, AvatarPart, CLOTH_COLORS, HAIR_COLORS } from './options';

/** L'encre des yeux et des sourires : le bleu nuit des cheveux sur les pochettes, jamais du noir. */
export const INK = '#14303A';

/** Les peaux des pochettes (`s4` et `s8`), prolongées des deux côtés : chaudes, jamais grises. */
export const SKIN: Record<AvatarLook['skin'], string> = {
  s1: '#FFE3D0', s2: '#FED2B4', s3: '#FBBE94', s4: '#F6AC7A', s5: '#E69A65', s6: '#D08451', s7: '#B66E44', s8: '#9B5A3A', s9: '#844A30',
  s10: '#74422D', s11: '#613726', s12: '#4F2D21',
};

export const HAIR: Record<(typeof HAIR_COLORS)[number], string> = {
  black: '#17323D', darkBrown: '#3B2620', brown: '#5B3726', chestnut: '#7E4C2C', lightBrown: '#A26C3E', darkBlond: '#C1914F', blond: '#E6BE68',
  platinum: '#F3E2B8', ginger: '#CF5F2C', auburn: '#8F3D28', grey: '#8F969C', white: '#EFEDE8', pink: '#F28AA6', lagoon: '#1C98A2', blue: '#3D6FC4',
  purple: '#8759BC', red: '#C8342F', green: '#4C9A62',
};

export const CLOTH: Record<(typeof CLOTH_COLORS)[number], string> = {
  coral: '#F2603F', sun: '#FFC94A', lagoon: '#0A7E8C', sand: '#EED6AE', white: '#FBF7F0', black: '#262B33', navy: '#1F3B57', sky: '#8CCBE8',
  pink: '#F6A5B8', lilac: '#BBA3E2', green: '#3F9A68', khaki: '#8B9257', orange: '#F58B33', red: '#D13B3A', burgundy: '#8C2F40', brown: '#8A5B3B',
  grey: '#AAB1B7', denim: '#4B73A0', mint: '#9ADBC5', purple: '#7B55B4',
};

/** Des teintes profondes : quelle que soit sa couleur, l'œil reste un petit ovale foncé, comme sur les pochettes. */
export const EYES: Record<AvatarLook['eyeColor'], string> = {
  dark: INK, brown: '#653A1D', hazel: '#745620', amber: '#96641A', green: '#2A6841', sea: '#176F6B', blue: '#22558F', lightBlue: '#397BAC',
  grey: '#55646F', violet: '#5B3F92',
};

export const LIPS: Record<Exclude<AvatarLook['lipColor'], 'natural'>, string> = {
  rose: '#E0748A', coral: '#EC6A50', red: '#CC2F39', berry: '#A32A52', brown: '#9A5440', plum: '#6D2C53',
};

export const SHADOW: Record<Exclude<AvatarLook['shadow'], 'none'>, string> = {
  rose: '#E88BA0', gold: '#D9A441', lagoon: '#1F9AA5', violet: '#9468C6', smoke: '#4A4550', green: '#5C9E63',
};

export const GLASSES: Record<AvatarLook['glassesColor'], string> = {
  black: '#23272F', gold: '#D9A441', silver: '#A9B3BB', brown: '#7A4E31', coral: '#F2603F', lagoon: '#0A7E8C', sand: '#E9CFA6', red: '#C8342F', white: '#FBF7F0',
  purple: '#7B55B4',
};

export const JEWEL: Record<AvatarLook['jewel'], string> = { gold: '#E5AE3B', silver: '#C3CBD1', pearl: '#F7F0E4', coral: '#F2603F', lagoon: '#1F9AA5' };

const TINTS: Partial<Record<AvatarPart, Readonly<Record<string, string>>>> = {
  skin: SKIN, eyeColor: EYES, shadow: SHADOW, lipColor: LIPS, browColor: HAIR, hairColor: HAIR, hairTips: HAIR, beardColor: HAIR, glassesColor: GLASSES, jewel: JEWEL,
};
/** La couleur que montre la pastille d'un choix. `null` : « aucune ». « Comme les cheveux » montre celle des cheveux. */
export function tintOf(look: AvatarLook, part: AvatarPart, choice: string): string | null {
  if (choice === 'none') return null;
  if (choice === 'same') return HAIR[look.hairColor];
  if (choice === 'natural') return mixHex(SKIN[look.skin], '#B4432F', 0.42);
  return (TINTS[part] ?? CLOTH)[choice as keyof typeof CLOTH] ?? null;
}
