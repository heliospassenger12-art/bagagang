/**
 * Couleurs du dessin de l'avatar. Elles font partie du DESSIN (comme celles d'une carte postale) : les mêmes en clair et en sombre.
 */
import type { AvatarLook, CLOTH_COLORS, HAIR_COLORS } from './options';

export const SKIN: Record<AvatarLook['skin'], string> = {
  s1: '#FCE4D6', s2: '#F9D5BD', s3: '#F3BC98', s4: '#EDB183', s5: '#E09E6C', s6: '#CF8A57', s7: '#B87447', s8: '#A0623B', s9: '#8A5136',
  s10: '#734129', s11: '#5B3323', s12: '#452720',
};

export const HAIR: Record<(typeof HAIR_COLORS)[number], string> = {
  black: '#1D2630', darkBrown: '#3B2620', brown: '#5B3726', chestnut: '#7E4C2C', lightBrown: '#A26C3E', darkBlond: '#C1914F', blond: '#E6BE68',
  platinum: '#F3E2B8', ginger: '#CF5F2C', auburn: '#8F3D28', grey: '#8F969C', white: '#EFEDE8', pink: '#F28AA6', lagoon: '#1C98A2', blue: '#3D6FC4',
  purple: '#8759BC', red: '#C8342F', green: '#4C9A62',
};

export const CLOTH: Record<(typeof CLOTH_COLORS)[number], string> = {
  coral: '#F2603F', sun: '#FFC94A', lagoon: '#0A7E8C', sand: '#EED6AE', white: '#FBF7F0', black: '#262B33', navy: '#1F3B57', sky: '#8CCBE8',
  pink: '#F6A5B8', lilac: '#BBA3E2', green: '#3F9A68', khaki: '#8B9257', orange: '#F58B33', red: '#D13B3A', burgundy: '#8C2F40', brown: '#8A5B3B',
  grey: '#AAB1B7', denim: '#4B73A0', mint: '#9ADBC5', purple: '#7B55B4',
};

export const EYES: Record<AvatarLook['eyeColor'], string> = {
  dark: '#3A2418', brown: '#7A4A26', hazel: '#9A7234', amber: '#C08A2C', green: '#55904C', sea: '#3F9C8C', blue: '#3B7CC4', lightBlue: '#77B6E2',
  grey: '#7D8B96', violet: '#8361BD',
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
