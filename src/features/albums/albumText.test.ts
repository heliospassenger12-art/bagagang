import { albumNote, type AlbumFacts } from './albumText';

const nothing = { waiting: 0, over: 0, refused: 0, videos: 0 };
const facts = (over: Partial<AlbumFacts> = {}): AlbumFacts => ({ mine: true, shared: true, reach: 'gang', offline: false, sending: nothing, ...over });

describe('la ligne d’un album partagé', () => {
  it('ne dit rien d’un album privé, ni d’un album à moi que tout le monde voit en entier', () => {
    expect(albumNote(facts({ shared: false, reach: 'notOnline', sending: { ...nothing, waiting: 3 } }))).toBeNull();
    expect(albumNote(facts())).toBeNull();
  });

  it('chez un autre, invite à ajouter ses photos', () => {
    expect(albumNote(facts({ mine: false }))).toBe('Album partagé : chacun peut y ajouter ses photos.');
  });

  it('voyage pas encore en ligne : personne ne le voit, à moi comme aux autres', () => {
    expect(albumNote(facts({ reach: 'notOnline' }))).toBe('Le gang ne le voit pas encore : invitez-le d’abord.');
    expect(albumNote(facts({ reach: 'stays' }))).toMatch(/restent sur cet appareil/);
  });

  it('dit d’abord ce qui va partir, puis ce qui reste ici, une seule chose à la fois', () => {
    const sending = { waiting: 3, over: 12, refused: 1, videos: 2 };
    expect(albumNote(facts({ sending }))).toBe('3 photos partent vers le groupe. Gardez BagaGang ouvert.');
    expect(albumNote(facts({ sending, offline: true }))).toBe('3 photos partiront au retour du réseau.');
    expect(albumNote(facts({ sending: { ...sending, waiting: 1 } }))).toBe('1 photo part vers le groupe. Gardez BagaGang ouvert.');
    expect(albumNote(facts({ sending: { ...sending, waiting: 0 } }))).toBe('12 photos restent sur cet appareil : 300 partagées au plus par voyage.');
    expect(albumNote(facts({ sending: { ...sending, waiting: 0, over: 0 } }))).toBe('1 photo n’a pas pu partir : elle reste sur cet appareil.');
    expect(albumNote(facts({ sending: { ...nothing, videos: 2 }, mine: false }))).toBe('Vos 2 vidéos restent sur cet appareil : le site n’envoie que les photos.');
  });
});
