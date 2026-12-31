import { inviteDetails, readInviteCard, writeInviteCard } from './inviteCard';
import { inviteAppLink, inviteTail, parseInviteLink } from './sync';
import { makeTrip } from './testing';

const KEY = 'A'.repeat(42) + 'Q';
const trip = makeTrip({ name: 'Week-end à Lyon', destination: 'Lyon, France', startDate: '2027-01-15', endDate: '2027-01-17' });
const link = (card: string) => `https://exemple.fr/rejoindre/ABCD2345#${inviteTail(KEY, card)}`;

it('un lien dit qui invite, quel voyage et quand, puis porte la clé', () => {
  const sent = link(writeInviteCard('Camille', trip));
  expect(readInviteCard(sent)).toEqual({ from: 'Camille', trip: 'Week-end à Lyon', place: 'Lyon, France', start: '2027-01-15', end: '2027-01-17' });
  // La clé reste lisible (anciennes versions comprises), et termine le lien.
  expect(parseInviteLink(sent)).toEqual({ code: 'ABCD2345', key: KEY });
  expect(sent.endsWith(KEY)).toBe(true);
  const app = inviteAppLink('ABCD2345', KEY, writeInviteCard('Inès', trip));
  expect(readInviteCard(app)?.from).toBe('Inès');
  expect(parseInviteLink(app)?.key).toBe(KEY);
});

it('sans annonce ou sans clé, le lien reste comme avant', () => {
  expect(inviteAppLink('ABCD2345')).toBe('bagagang://rejoindre/ABCD2345');
  expect(inviteAppLink('ABCD2345', KEY)).toBe(`bagagang://rejoindre/ABCD2345?k=${KEY}`);
  expect(readInviteCard(inviteAppLink('ABCD2345', KEY))).toBeNull();
});

it('un aller simple n’annonce pas de retour', () => {
  const card = readInviteCard(link(writeInviteCard('', { ...trip, oneWay: true })));
  expect(card).toMatchObject({ from: '', end: null });
  expect(inviteDetails(card!)).not.toContain('17');
});

it('un long road trip en japonais ou en émojis reste lisible', () => {
  const card = readInviteCard(link(writeInviteCard('🧳'.repeat(40), { ...trip, name: '東'.repeat(90), destination: '🏝️'.repeat(200) })));
  expect(card).toMatchObject({ from: '🧳'.repeat(30), trip: '東'.repeat(60), start: '2027-01-15' });
});

it('« Lyon » n’est écrit qu’une fois', () => {
  const card = readInviteCard(link(writeInviteCard('Camille', trip)))!;
  expect(inviteDetails(card)).toBe('15–17 janv. 2027');
  expect(inviteDetails({ ...card, trip: 'Nos vacances' })).toContain('Lyon, France · ');
});

describe('l’annonce vient d’un lien que n’importe qui peut fabriquer', () => {
  it('elle est courte, sur une ligne, sans caractère caché', () => {
    const card = readInviteCard(link(writeInviteCard(`Cam\nille\u202E\u200B${'x'.repeat(200)}`, { ...trip, name: `Lyon\r\n2024${'y'.repeat(500)}` })))!;
    expect(card.from.startsWith('Cam ille')).toBe(true);
    expect(card.from.length).toBeLessThanOrEqual(30);
    expect(card.trip.length).toBeLessThanOrEqual(60);
    expect(`${card.from}${card.trip}`).not.toMatch(/[\n\r\u202E\u200B]/);
  });

  it('elle ne parle jamais au nom de BagaGang, et n’envoie nulle part ailleurs', () => {
    for (const from of ['BagaGang', 'Équipe Baga-Gang', 'bagagang.com', 'ＢａｇａＧａｎｇ', 'www.exemple.fr', 'moi@exemple.fr']) {
      expect(readInviteCard(link(writeInviteCard(from, trip)))).toMatchObject({ from: '', trip: 'Week-end à Lyon' });
    }
    // Un voyage vraiment nommé ainsi s'annonce par son lieu.
    expect(readInviteCard(link(writeInviteCard('Camille', { ...trip, name: 'Le BagaGang à Lyon' })))).toMatchObject({ from: 'Camille', trip: 'Lyon, France' });
    expect(readInviteCard(link(writeInviteCard('Camille', { ...trip, name: 'Compte à vérifier : https://exemple.fr', destination: 'BagaGang' })))).toBeNull();
    expect(readInviteCard(link(writeInviteCard('Anne-Lise', { ...trip, name: 'Le gang à Lyon' })))).toMatchObject({ from: 'Anne-Lise', trip: 'Le gang à Lyon' });
  });

  it('abîmée, trop longue ou sans dates : pas d’annonce, et le lien marche quand même', () => {
    const good = writeInviteCard('Camille', trip);
    for (const card of ['', '%', 'AAAA', good.slice(0, 12), 'A'.repeat(5000)]) {
      const sent = link(card);
      expect(readInviteCard(sent)).toBeNull();
      expect(parseInviteLink(sent)?.key).toBe(KEY);
    }
    const noDate = Buffer.from('Camille\nLyon\nLyon\ndemain\n').toString('base64url');
    expect(readInviteCard(link(noDate))).toBeNull();
  });
});
