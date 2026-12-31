/** Ce qui part vers le service d'adresses de l'État, et seulement cela. */
import { findAddress } from './addressSearch';

const fetcher = jest.fn();
beforeEach(() => {
  fetcher.mockReset();
  global.fetch = fetcher as unknown as typeof fetch;
});
const answer = (...features: unknown[]) => ({ ok: true, headers: { get: () => null }, json: async () => ({ features }) });
const street = (label: string, name: string, city: string, type = 'housenumber') => ({ geometry: { coordinates: [4.835792, 45.765523] }, properties: { _type: 'address', type, label, street: name, name, city, postcode: '69001' } });
const asked = () => fetcher.mock.calls.map(([url]) => new URL(url as string).searchParams.get('q'));

it('l’adresse part seule, sans cookie, sans page d’origine, et le navigateur ne la garde pas', async () => {
  fetcher.mockResolvedValue(answer(street('10 Rue de la République 69001 Lyon', 'Rue de la République', 'Lyon')));
  expect(await findAddress('10 rue de la République, Lyon, code 4512B', 'Lyon')).toEqual({ point: { latitude: 45.765523, longitude: 4.835792 }, label: '10 Rue de la République 69001 Lyon', exact: true });
  const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
  expect(url).toBe('https://data.geopf.fr/geocodage/search?q=10%20rue%20de%20la%20R%C3%A9publique%2C%20Lyon&index=address&limit=5');
  expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  expect(init).not.toHaveProperty('headers');
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('sans ville écrite, la redemande avec celle du voyage', async () => {
  fetcher
    .mockResolvedValueOnce(answer(street('10 Rue de la République 31300 Toulouse', 'Rue de la République', 'Toulouse')))
    .mockResolvedValueOnce(answer(street('10 Rue de la République 69001 Lyon', 'Rue de la République', 'Lyon')));
  expect(await findAddress('10 rue de la République', 'Lyon')).toMatchObject({ label: '10 Rue de la République 69001 Lyon' });
  expect(asked()).toEqual(['10 rue de la République', '10 rue de la République, Lyon']);
});

it('introuvable : une seule demande si la ville y était déjà', async () => {
  fetcher.mockResolvedValue(answer());
  expect(await findAddress('3 rue Inconnue, Lyon', 'Lyon')).toBe('none');
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('rien ne part quand ce n’est pas une adresse', async () => {
  expect(await findAddress('Chez Malik', 'Annecy')).toBe('none');
  expect(fetcher).not.toHaveBeenCalled();
});

it('sans réseau ou service en panne : on le dit, sans erreur', async () => {
  fetcher.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  expect(await findAddress('3 rue X, Lyon', 'Lyon')).toBe('down');
  fetcher.mockResolvedValueOnce({ ok: false, status: 503, headers: { get: () => null } });
  expect(await findAddress('3 rue X, Lyon', 'Lyon')).toBe('down');
});
