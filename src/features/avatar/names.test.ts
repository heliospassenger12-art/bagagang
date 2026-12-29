import { AVATAR_PAGES, AVATAR_PARTS, AVATAR_SECTIONS, choicesOf, type AvatarPage } from '@/domain/avatar';
import { fr } from '@/i18n/fr';

import { choiceLabel, choiceName, partName, rowTitle } from './names';

const PAGES = Object.keys(AVATAR_PAGES) as AvatarPage[];

describe('noms des réglages de l’avatar', () => {
  test('chaque réglage et chaque choix a son nom', () => {
    for (const part of AVATAR_PARTS) {
      expect(partName(part)).not.toContain('avatar.');
      const names = choicesOf(part).map((choice) => choiceName(part, choice));
      for (const name of names) expect([part, name, name.includes('avatar.')]).toEqual([part, name, false]);
      // Deux choix voisins ne portent jamais le même nom : à l'oreille, rien ne les distinguerait.
      expect([part, new Set(names).size]).toEqual([part, names.length]);
    }
  });

  test('chaque page et chaque rubrique a son nom, sans rien en trop', () => {
    expect(Object.keys(fr.avatar.pages).sort()).toEqual([...PAGES].sort());
    expect(Object.keys(fr.avatar.sections).sort()).toEqual([...Object.keys(AVATAR_SECTIONS), 'start'].sort());
    expect(Object.keys(fr.avatar.parts).sort()).toEqual([...AVATAR_PARTS].sort());
    for (const [part, choices] of Object.entries(fr.avatar.choices)) expect([part, Object.keys(choices).sort()]).toEqual([part, [...choicesOf(part as (typeof AVATAR_PARTS)[number])].sort()]);
  });

  test('VoiceOver lit le réglage puis le choix', () => {
    expect(choiceLabel('hair', 'pony')).toBe('Coiffure : Queue de cheval');
    expect(choiceLabel('skin', 's12')).toBe('Peau : Teinte 12 sur 12');
    expect(choiceLabel('browColor', 'same')).toBe('Couleur des sourcils : Comme les cheveux');
  });

  test('peu de mots à l’écran : un nom seulement quand deux rangées se ressemblent', () => {
    const titles = (page: AvatarPage) => AVATAR_PAGES[page].map((_, index) => rowTitle(AVATAR_PAGES[page], index));
    expect(titles('nose')).toEqual([null, null]);
    expect(titles('hair')).toEqual(['Couleur', 'Pointes', null]);
    expect(titles('eyes')).toEqual([null, null, null, null, null]);
    expect(titles('skin')).toEqual([null, 'Taches de rousseur', 'Grain de beauté', 'Joues', 'Petites rides']);
  });
});
