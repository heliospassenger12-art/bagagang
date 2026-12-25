import { fr } from '@/i18n/fr';

import { EVENT_TASTES } from './themeGroups';
import { searchThemes } from './themeSearch';
import { INTEREST_THEMES } from './interests';

const words = fr.discover.themeSearch.words as Record<string, string>;
const labels = { ...fr.discover.themes, ...fr.discover.eventTastes } as Record<string, string>;
const all = [...INTEREST_THEMES, ...EVENT_TASTES].map((key) => ({ key: key as string, label: labels[key], words: words[key] }));
const find = (query: string) => searchThemes(all, query).map((theme) => theme.key);

describe('la loupe des thèmes', () => {
  it('chaque thème a des mots à chercher', () => {
    expect(all.filter((theme) => !theme.label || !theme.words)).toEqual([]);
  });

  it('un mot du quotidien mène au bon thème, avec ou sans accent, au singulier ou au pluriel', () => {
    expect(find('chiens de traîneau')).toEqual(['snow']);
    expect(find('BIERE')).toEqual(['nightlife']);
    expect(find('escape')).toEqual(['games']);
    expect(find('chateaux')).toContain('monuments');
    expect(find('sauna')).toContain('wellness');
    expect(find('concert')[0]).toBe('concerts');
  });

  it('le nom du thème passe avant les autres mots', () => {
    expect(find('plage')[0]).toBe('beaches');
    expect(find('marché')[0]).toBe('markets');
  });

  it('rien de tapé, une lettre ou un mot inconnu : rien', () => {
    expect(find('')).toEqual([]);
    expect(find('c')).toEqual([]);
    expect(find('xylophone')).toEqual([]);
  });
});
