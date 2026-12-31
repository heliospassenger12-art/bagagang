/** Les boutons « Voir le menu », « Site du restaurant »… : le vrai lien, sinon une recherche qui dit que c'en est une. */
import { act, createElement } from 'react';
import { createRoot } from 'test-renderer';

import { skiResortFor } from '@/data/ski';
import { openOfficialLink } from '@/services/officialLinks';
import { loadPlaceLinks } from '@/services/placeLinks';

import { PlaceLinkButtons, type PlaceLinkButtonsProps } from './PlaceLinkButtons';

jest.mock('@/services/officialLinks', () => ({ openOfficialLink: jest.fn(async () => true) }));
jest.mock('@/services/placeLinks', () => ({ loadPlaceLinks: jest.fn() }));
const mockSeen: { title: string; testID: string; onPress: () => void }[] = [];
jest.mock('@/ui', () => ({
  useTheme: () => ({ spacing: {} }),
  useToast: () => ({ show: jest.fn() }),
  Button: (props: { title: string; testID: string; onPress: () => void }) => {
    mockSeen.push(props);
    return null;
  },
}));

const NONE = { site: null, menu: null, brand: null };
async function shown(props: Partial<PlaceLinkButtonsProps> & Pick<PlaceLinkButtonsProps, 'place'>, links: Partial<typeof NONE> | Record<string, string> = {}) {
  jest.mocked(loadPlaceLinks).mockResolvedValue({ ...NONE, ...links });
  const root = createRoot();
  await act(async () => root.render(createElement(PlaceLinkButtons, { city: 'Orcières', ...props })));
  mockSeen.length = 0;
  await act(async () => root.render(createElement(PlaceLinkButtons, { city: 'Orcières', ...props })));
  const buttons = [...mockSeen];
  act(() => root.unmount());
  return buttons;
}
const place = (kind: 'restaurant' | 'paragliding' | 'localShop') => ({ id: `osm:node/${kind}`, name: 'Chez Lou', address: '', kind });

it('restaurant : le menu d’abord, puis son site', async () => {
  const buttons = await shown({ place: place('restaurant') }, { site: 'https://lou.test', menu: 'https://lou.test/menu' });
  expect(buttons.map((one) => one.title)).toEqual(['Voir le menu', 'Site du restaurant']);
  await act(async () => buttons[0]!.onPress());
  expect(openOfficialLink).toHaveBeenLastCalledWith('https://lou.test/menu');
});

it('sans site connu : une recherche, avec le nom et la ville seulement', async () => {
  const [search, ...rest] = await shown({ place: place('restaurant') });
  expect(rest).toEqual([]);
  expect(search!.title).toBe('Chercher le menu sur le web');
  await act(async () => search!.onPress());
  expect(openOfficialLink).toHaveBeenLastCalledWith(`https://www.google.com/search?q=${encodeURIComponent('Chez Lou Orcières menu')}`);
});

it('au ski, une activité sans site renvoie à celui de la station ; une boutique, à son enseigne', async () => {
  const resort = skiResortFor('Orcières Merlette 1850');
  expect((await shown({ place: place('paragliding'), resort })).map((one) => one.testID)).toEqual(['place-resort', 'place-search']);
  expect((await shown({ place: place('localShop'), resort }, { brand: 'https://sherpa.test' })).map((one) => one.testID)).toEqual(['place-brand', 'place-search']);
  expect((await shown({ place: place('paragliding'), resort }, { site: 'https://ailes.test' })).map((one) => one.testID)).toEqual(['place-website']);
});
