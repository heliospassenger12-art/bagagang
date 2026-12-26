import { act, useEffect } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { usePickedStop } from './usePickedStop';

type Picked = ReturnType<typeof usePickedStop>;
const seen: { now: Picked } = { now: [null, () => undefined] };
function Probe({ route }: { route: string }) {
  const picked = usePickedStop(route);
  useEffect(() => {
    seen.now = picked;
  });
  return null;
}

let root: Root;
const show = (route: string) => act(async () => root.render(<Probe route={route} />));
const pick = (index: number | null) => act(async () => seen.now[1](index));

beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

describe('étape choisie d’un road trip', () => {
  it('retient l’étape touchée, puis l’oublie', async () => {
    await show('Lisbonne → Porto → Braga');
    expect(seen.now[0]).toBeNull();
    await pick(2);
    expect(seen.now[0]).toBe(2);
    await pick(null);
    expect(seen.now[0]).toBeNull();
  });

  it('une étape retirée du voyage n’est plus choisie : elle n’existe plus dans la liste', async () => {
    await show('Lisbonne → Porto → Braga');
    await pick(2);
    await show('Lisbonne → Porto');
    expect(seen.now[0]).toBeNull();
    await pick(1);
    expect(seen.now[0]).toBe(1);
  });
});
