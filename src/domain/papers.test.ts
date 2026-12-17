import type { EntryRule } from './entryRules';
import { missingPapers, paperFor, paperSlots, type TravelPaper } from './papers';

const EU: EntryRule = { document: 'id-or-passport', notes: [], source: 'https://www.service-public.gouv.fr/' };
const US: EntryRule = {
  document: 'passport',
  notes: [],
  authorization: { name: 'ESTA', note: '', url: 'https://esta.cbp.dhs.gov/' },
  source: 'https://www.diplomatie.gouv.fr/',
};

function paper(kind: TravelPaper['kind'], name: string | null = null, addedAt = '2026-12-01T10:00:00.000Z'): TravelPaper {
  return { id: `${kind}-${addedAt}`, kind, name, file: `papers/${kind}.jpg`, fileKind: 'image', addedAt };
}

describe('mes papiers', () => {
  it('propose la carte ET le passeport en Europe, le passeport et l’autorisation aux États-Unis', () => {
    expect(paperSlots(EU).map((s) => s.kind)).toEqual(['id-card', 'passport']);
    expect(paperSlots(US)).toEqual([
      { kind: 'passport', name: null },
      { kind: 'authorization', name: 'ESTA' },
    ]);
    expect(paperSlots(null).map((s) => s.kind)).toEqual(['id-card', 'passport']);
  });

  it('sans pays (« Mes papiers » du compte), montre aussi les autorisations déjà rangées, une fois chacune', () => {
    const stored = [paper('authorization', 'ESTA'), paper('authorization', 'ESTA', '2026-12-02T10:00:00.000Z'), paper('id-card')];
    expect(paperSlots(null, stored)).toEqual([
      { kind: 'id-card', name: null },
      { kind: 'passport', name: null },
      { kind: 'authorization', name: 'ESTA' },
    ]);
    // Avec un pays, on s'en tient à ce que ce pays demande.
    expect(paperSlots(EU, stored).map((s) => s.kind)).toEqual(['id-card', 'passport']);
  });

  it('alerte tant qu’un papier demandé manque', () => {
    expect(missingPapers(EU, [])).toEqual(['identity']);
    // En Europe, la carte d'identité suffit.
    expect(missingPapers(EU, [paper('id-card')])).toEqual([]);
    // Aux États-Unis, la carte ne suffit pas ; l'autorisation d'un AUTRE pays non plus.
    expect(missingPapers(US, [paper('id-card'), paper('authorization', 'ETA')])).toEqual(['identity', 'authorization']);
    expect(missingPapers(US, [paper('passport'), paper('authorization', 'ESTA')])).toEqual([]);
  });

  it('sans relevé officiel (France, pays inconnu), aucune alerte', () => {
    expect(missingPapers(null, [])).toEqual([]);
  });

  it('montre le papier le plus récent d’un emplacement', () => {
    const latest = paper('passport', null, '2026-12-10T10:00:00.000Z');
    expect(paperFor({ kind: 'passport', name: null }, [paper('passport'), latest])).toBe(latest);
  });
});
