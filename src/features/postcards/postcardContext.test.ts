import type { Trip, User } from '@/domain/types';

import { defaultPostcardTitle, templateContextFor } from './postcardContext';

const contextOf = (destination: string) => templateContextFor({ destination, name: 'Mon voyage', startDate: '2027-05-14' } as Trip, { name: 'Camille' } as User);

describe('une carte pré-remplie avec le voyage', () => {
  it('road trip : les noms courts, ce qui tient sur une ligne', () => {
    const { destination, greeting, dateLabel } = contextOf('Lisbonne (3 nuits) → Evora (2 nuits) → Sagres (Faro) (2 nuits) → Lagos, Portugal (1 nuit) → Faro');
    expect([destination, greeting, dateLabel]).toEqual(['Lisbonne → Faro', 'Bons baisers de Lisbonne → Faro', 'mai 2027']);
    expect(contextOf('Lisbonne (3 nuits) → Sagres (Faro)').destination).toBe('Lisbonne → Sagres');
  });

  it('écrit « de », « d’ » ou « du » comme il faut, au-dessus du nom entier', () => {
    const said = (text: string) => {
      const { lead, destination, greeting } = contextOf(text);
      return [lead, destination, greeting];
    };
    expect(said('Rome, Italie')).toEqual(['Bons baisers de', 'Rome', 'Bons baisers de Rome']);
    expect(said('Italie')).toEqual(['Bons baisers d’', 'Italie', 'Bons baisers d’Italie']);
    expect(said('Japon')).toEqual(['Bons baisers du', 'Japon', 'Bons baisers du Japon']);
    expect(said('Le Havre')).toEqual(['Bons baisers', 'Le Havre', 'Bons baisers du Havre']);
    expect(said('')).toEqual(['Bons baisers de', 'Mon voyage', 'Bons baisers de Mon voyage']);
  });

  it('propose un titre', () => {
    expect(defaultPostcardTitle({ destination: 'Annecy' } as Trip)).toBe('Carte d’Annecy');
    expect(defaultPostcardTitle({ destination: '' } as Trip)).toBe('Ma carte postale');
  });
});
