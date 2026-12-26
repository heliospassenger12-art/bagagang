import { readFileSync } from 'fs';
import { join } from 'path';

import { TRAINS } from '@/domain/__fixtures__/trains';
import { readTripFeed } from '@/domain/gtfsRealtime';
import { decodeRails } from '@/domain/rails';
import { readTrains } from '@/domain/trainRadar';

import { trainFacts } from './trainFacts';

const rails = decodeRails(JSON.parse(readFileSync(join(__dirname, '../../../public/radar/rails.json'), 'utf8')))!;
const [tgv, intercites] = readTrains(readTripFeed(Uint8Array.from(atob(TRAINS), (c) => c.charCodeAt(0))), rails);
const at = (clock: string) => Date.parse(`2026-12-26T${clock}:00.000Z`);

describe('la fiche d’un train', () => {
  it('dit le prochain arrêt, à l’heure de Paris, et le retard à l’arrivée', () => {
    expect(trainFacts(tgv, at('10:30'))).toMatchObject({
      title: 'TGV INOUI 6964',
      status: 'Prochain arrêt : Paris Gare de Lyon, 12:25',
      line: { from: { name: 'Annecy', time: '08:29' }, to: { name: 'Paris Gare de Lyon', time: '12:25' }, late: '+10 min' },
      spoken: 'TGV INOUI 6964. Prochain arrêt : Paris Gare de Lyon, 12:25. De Annecy, 08:29, à Paris Gare de Lyon, 12:25.',
      facts: [],
      note: 'Position calculée d’après les horaires de la SNCF',
    });
  });

  it('à quai, puis arrivé', () => {
    expect(trainFacts(tgv, at('08:15')).status).toMatch(/^À quai : .+, départ 09:23$/);
    expect(trainFacts(tgv, at('11:30'))).toMatchObject({ status: 'Arrivé à Paris Gare de Lyon', line: { share: 1 } });
  });

  it('ne dit « À l’heure » que si rien n’annonce de retard', () => {
    const calls = intercites.calls.map((call) => ({ ...call, late: 0 }));
    const [first, second] = calls;
    const now = (first.departs + second.arrives) / 2;
    expect(trainFacts({ ...intercites, calls }, now)).toMatchObject({ line: { late: null }, facts: [{ label: 'À l’heure' }] });
    // En retard au prochain arrêt, même s'il doit rattraper avant la fin : on ne promet rien.
    const slow = calls.map((call, i) => (i === 1 ? { ...call, late: 6 } : call));
    expect(trainFacts({ ...intercites, calls: slow }, now)).toMatchObject({ line: { late: null }, facts: [] });
  });
});
