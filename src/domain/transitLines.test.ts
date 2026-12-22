import { sanitizeTransitLines, transitKey, transitLineRoute, transitLinesFromOverpass, transitLinesQuery } from './transitLines';

const rel = (tags: Record<string, string>) => ({ type: 'relation', id: 1, tags });

describe('lignes de métro et de tram (OpenStreetMap)', () => {
  it('demande seulement les étiquettes, autour du centre arrondi', () => {
    const query = transitLinesQuery({ latitude: 48.85661, longitude: 2.35222 });
    expect(query).toContain('around:15000,48.857,2.352');
    expect(query).toContain('subway|light_rail|tram');
    expect(query).toContain('out tags');
  });

  it('réunit les deux sens, trie métro avant tram et par numéro', () => {
    const lines = transitLinesFromOverpass({
      elements: [
        rel({ type: 'route', route: 'tram', ref: 'T3a', from: 'Pont du Garigliano', to: 'Porte de Vincennes', network: 'RATP' }),
        rel({ type: 'route', route: 'subway', ref: '10', from: 'A', to: 'B', network: 'RATP' }),
        rel({ type: 'route', route: 'subway', ref: '2', from: 'Porte Dauphine', to: 'Nation', network: 'RATP' }),
        rel({ type: 'route', route: 'subway', ref: '2', from: 'Nation', to: 'Porte Dauphine', network: 'RATP', colour: '#0064b0' }),
        rel({ type: 'route', route: 'bus', ref: '38' }),
        rel({ type: 'route', route: 'subway' }),
      ],
    });
    expect(lines.map((line) => `${line.mode} ${line.ref}`)).toEqual(['subway 2', 'subway 10', 'tram T3a']);
    expect(lines[0]).toMatchObject({ from: 'Porte Dauphine', to: 'Nation', colour: '#0064B0' });
    expect(transitLineRoute(lines[0]!)).toBe('Porte Dauphine ↔ Nation');
  });

  it('ne garde jamais une couleur ou un texte abîmés', () => {
    const [line] = transitLinesFromOverpass({ elements: [rel({ route: 'tram', name: 'Ligne  verte', colour: 'javascript:alert(1)' })] });
    expect(line).toMatchObject({ name: 'Ligne verte', colour: null, from: '', to: '' });
    expect(transitLineRoute(line!)).toBe('Ligne verte');
    expect(transitLineRoute({ ...line!, from: 'Gare', to: 'Gare' })).toBe('Gare');
    expect(transitLinesFromOverpass(null)).toEqual([]);
    expect(transitLinesFromOverpass({ elements: 'x' })).toEqual([]);
    expect(sanitizeTransitLines([{ mode: 'bus', ref: '1' }, { mode: 'tram', ref: 'x'.repeat(40) }, 3])).toHaveLength(1);
  });

  it('range par centre arrondi', () => {
    expect(transitKey({ latitude: 48.8566, longitude: 2.3522 })).toBe('48.86,2.35');
    expect(transitKey({ latitude: 200, longitude: 0 })).toBeNull();
  });
});
