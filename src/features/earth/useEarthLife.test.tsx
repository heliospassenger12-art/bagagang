import { act, useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { createRoot, type Root } from 'test-renderer';

import { useEarthLife } from './useEarthLife';

const mockPhone = { focused: true, offline: false };
jest.mock('expo-router', () => ({ useIsFocused: () => mockPhone.focused }));
jest.mock('@/services/network', () => ({ useIsOffline: () => mockPhone.offline }));

type Life = ReturnType<typeof useEarthLife>;
const seen: { life: Life | null } = { life: null };
function Probe() {
  const life = useEarthLife(() => undefined);
  useEffect(() => {
    seen.life = life;
  });
  return null;
}

let root: Root;
let wake: (state: AppStateStatus) => void;
const show = (phone: Partial<typeof mockPhone> = {}) =>
  act(async () => {
    Object.assign(mockPhone, phone);
    root.render(<Probe />);
  });
const fail = (reason: 'webgl' | 'script' | 'network') => act(async () => seen.life!.onBroken(reason));

beforeEach(async () => {
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    wake = listener as typeof wake;
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
  root = createRoot();
  await show({ focused: true, offline: false });
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});

describe('vie d’une carte', () => {
  it('une carte qui n’a pas pu se charger réessaie quand on revient dans l’app', async () => {
    await fail('network');
    expect(seen.life!.failed).toBe(true);
    await act(async () => wake('background'));
    expect(seen.life!.failed).toBe(true);
    await act(async () => wake('active'));
    expect(seen.life!.failed).toBe(false);
  });

  it('… quand on revient sur l’écran', async () => {
    await fail('script');
    await show({ focused: false });
    expect(seen.life!.failed).toBe(true);
    await show({ focused: true });
    expect(seen.life!.failed).toBe(false);
  });

  it('… et quand le réseau revient, jamais avant', async () => {
    await show({ offline: true });
    await fail('network');
    await act(async () => wake('active'));
    await show({ focused: false });
    await show({ focused: true });
    expect(seen.life!.failed).toBe(true);
    await show({ offline: false });
    expect(seen.life!.failed).toBe(false);
  });

  it('un téléphone qui ne sait pas dessiner en 3D garde le dessin de secours', async () => {
    await fail('webgl');
    await act(async () => wake('active'));
    await show({ focused: false });
    await show({ focused: true });
    expect(seen.life!.failed).toBe(true);
  });
});
