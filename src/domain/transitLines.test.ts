import { BUS_MODES, BUS_RADIUS_KM, sanitizeTransitLines, transitKey, transitLineRoute, transitLinesFromOverpass, transitLinesQuery } from './transitLines';

const rel = (tags: Record<string, string>) => ({ type: 'relation', id: 1, tags });

describe('lignes de métro et de tram (OpenStreetMap)', () => {
  it('demande seulement les étiquettes, autour du centre arrondi', () => {
    const query = transitLinesQuery({ latitude: 48.85661, longitude: 2.35222 });
    expect(query).toContain('around:15000,48.857,2.352');
    expect(query).toContain('subway|light_rail|tram');
    expect(query).toContain('out tags');
    expect(query).toContain('funicular|monorail|ferry');
  });

  it('réunit les deux sens, trie métro avant tram et par numéro', () => {
    const lines = transitLinesFromOverpass({
      elements: [
        rel({ type: 'route', route: 'tram', ref: 'T3a', from: 'Pont du Garigliano', to: 'Porte de Vincennes', network: 'RATP' }),
        rel({ type: 'route', route: 'subway', ref: '10', from: 'A', to: 'B', network: 'RATP' }),
        rel({ type: 'route', route: 'subway', ref: '2', from: 'Porte Dauphine', to: 'Nation', network: 'RATP' }),
        rel({ type: 'route', route: 'subway', ref: '2', from: 'Nation', to: 'Porte Dauphine', network: 'RATP', colour: '#0064b0' }),
        rel({ type: 'route', route: 'train', ref: '38' }),
        rel({ type: 'route', route: 'subway' }),
      ],
    });
    expect(lines.map((line) => `${line.mode} ${line.ref}`)).toEqual(['subway 2', 'subway 10', 'tram T3a']);
    expect(lines[0]).toMatchObject({ from: 'Porte Dauphine', to: 'Nation', colour: '#0064B0' });
    expect(transitLineRoute(lines[0]!)).toBe('Porte Dauphine ↔ Nation');
  });

  it('ne garde jamais une couleur ou un texte abîmés', () => {
    const [line] = transitLinesFromOverpass({ elements: [rel({ route: 'tram', ref: 'V', name: 'Ligne  verte', colour: 'javascript:alert(1)' })] });
    expect(line).toMatchObject({ name: 'Ligne verte', colour: null, from: '', to: '' });
    expect(transitLineRoute(line!)).toBe('Ligne verte');
    expect(transitLineRoute({ ...line!, from: 'Gare', to: 'Gare' })).toBe('Gare');
    expect(transitLinesFromOverpass(null)).toEqual([]);
    // Ligne disparue : ni numéro ni arrêt.
    expect(transitLinesFromOverpass({ elements: [rel({ route: 'tram', name: 'Ancienne ligne' })] })).toEqual([]);
    expect(transitLinesFromOverpass({ elements: 'x' })).toEqual([]);
    expect(sanitizeTransitLines([{ mode: 'train', ref: '1' }, { mode: 'tram', ref: 'x'.repeat(40) }, 3])).toHaveLength(1);
  });

  it('range par centre arrondi', () => {
    expect(transitKey({ latitude: 48.8566, longitude: 2.3522 })).toBe('48.86,2.35');
    expect(transitKey({ latitude: 200, longitude: 0 })).toBeNull();
  });

  it('lit le plan d’une ligne : ses arrêts dans l’ordre, le sens le plus complet, sans doublon voisin', () => {
    const node = (id: number, name: string) => ({ type: 'node', id, tags: { name } });
    const stop = (ref: number, role = 'stop') => ({ type: 'node', ref, role });
    const lines = transitLinesFromOverpass({
      elements: [
        { type: 'relation', id: 1, tags: { type: 'route', route: 'bus', ref: '7' }, members: [stop(1), { type: 'way', ref: 9, role: '' }, stop(2)] },
        { type: 'relation', id: 2, tags: { type: 'route', route: 'bus', ref: '7' }, members: [stop(3, 'stop_entry_only'), stop(3), stop(2), stop(99), stop(1, 'stop_exit_only'), stop(4, 'platform')] },
        { type: 'relation', id: 3, tags: { type: 'route', route: 'ferry', ref: 'F' }, members: [stop(1, 'platform'), stop(3, 'platform')] },
        node(1, 'Essai A'), node(2, 'Essai B'), node(3, 'Essai C'), node(4, 'Essai D'),
      ],
    });
    expect(lines.map((line) => [line.mode, line.ref, line.stops])).toEqual([
      ['bus', '7', ['Essai C', 'Essai B', 'Essai A']],
      ['ferry', 'F', ['Essai A', 'Essai C']],
    ]);
  });

  it('demande les bus à part, moins loin', () => {
    const query = transitLinesQuery({ latitude: 38.7223, longitude: -9.1393 }, BUS_MODES, BUS_RADIUS_KM);
    expect(query).toContain('^(trolleybus|bus)$');
    expect(query).toContain('around:10000,38.722,-9.139');
    expect(query).toContain('out body');
  });
});
