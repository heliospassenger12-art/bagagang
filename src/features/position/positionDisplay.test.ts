import { deviceTimeZone, zonedWallTimeToUtc } from '@/domain/dates';

import { seenByText, type MySharing } from './positionDisplay';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const at = (hour: number) => Date.parse(zonedWallTimeToUtc({ year: 2027, month: 1, day: 16, hour, minute: 0 }, deviceTimeZone()));
const now = at(15);
const others = [{ id: 'lea', name: 'Léa' }, { id: 'tom', name: 'Thomas' }, { id: 'ines', name: 'Inès' }];
const said = (state: Partial<MySharing>) => seenByText({ mine: [], known: true, stopping: false, now, ...state }, others);
const until = (...ids: string[]) => ids.map((viewerId) => ({ viewerId, endsAt: at(18) }));

describe('« Où est le gang ? » dit toujours qui me voit', () => {
  it('personne, quand on en est sûr ; sinon rien, jamais une fausse promesse', () => {
    expect(said({})).toEqual({ text: 'Personne ne voit où vous êtes', seen: false });
    expect(said({ known: false })).toBeNull();
    expect(said({ known: false, stopping: true })).toEqual({ text: 'Votre dernière position reste visible jusqu’au retour du réseau', seen: true });
  });

  it('les prénoms de ceux qui me voient, et jusqu’à quand', () => {
    expect(said({ mine: until('tom') })).toEqual({ text: 'Thomas voit où vous êtes · jusqu’à 18:00', seen: true });
    expect(said({ mine: until('ines', 'lea') })?.text).toBe('Léa et Inès voient où vous êtes · jusqu’à 18:00');
    expect(said({ mine: until('ines', 'lea', 'tom') })?.text).toBe('Tout le gang voit où vous êtes · jusqu’à 18:00');
    // Des heures de fin différentes : elles se lisent dans « En cours ».
    expect(said({ mine: [...until('tom'), { viewerId: 'lea', endsAt: at(20) }] })?.text).toBe('Léa et Thomas voient où vous êtes');
    // Sans réseau, ce que ce téléphone partage reste écrit.
    expect(said({ mine: until('tom'), known: false })?.seen).toBe(true);
  });

  it('arrêté pour l’un sans réseau, pas pour l’autre : les deux se disent', () => {
    expect(said({ mine: until('lea'), known: false, stopping: true })?.text).toBe('Léa voit où vous êtes · jusqu’à 18:00 · un arrêt attend le réseau');
  });

  it('à deux, le prénom plutôt que « tout le gang »', () => {
    expect(seenByText({ mine: until('lea'), known: true, stopping: false, now }, others.slice(0, 1))?.text).toBe('Léa voit où vous êtes · jusqu’à 18:00');
  });
});
