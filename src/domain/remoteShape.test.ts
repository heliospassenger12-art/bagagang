import { isSharedFilePath, safeFileValue, sanitizeRemoteRow } from './remoteShape';
import { fromRemoteRow } from './sync';

describe('chemins de fichiers reçus', () => {
  it('accepte seulement un dossier partagé et un nom simple', () => {
    expect(isSharedFilePath('media/a1b2.jpg')).toBe(true);
    expect(isSharedFilePath('postcards/x_y-z.png')).toBe(true);
    expect(isSharedFilePath('papers/passeport.jpg')).toBe(false);
    expect(isSharedFilePath('exports/carnet.pdf')).toBe(false);
    expect(isSharedFilePath('media/../papers/passeport.jpg')).toBe(false);
    expect(isSharedFilePath('media/..')).toBe(false);
    expect(isSharedFilePath('media/a/b.jpg')).toBe(false);
    expect(isSharedFilePath('/etc/passwd')).toBe(false);
    expect(isSharedFilePath(42)).toBe(false);
  });

  it('refuse une adresse Internet ou un chemin du téléphone', () => {
    expect(safeFileValue('https://exemple.test/pixel.gif')).toBeNull();
    expect(safeFileValue('//exemple.test/pixel.gif')).toBeNull();
    expect(safeFileValue('file:///var/mobile/Documents/escale/papers/passeport.jpg')).toBeNull();
    expect(safeFileValue('/var/mobile/Documents/escale/papers/passeport.jpg')).toBeNull();
    expect(safeFileValue('data:text/html,<script>1</script>')).toBeNull();
    expect(safeFileValue('javascript:alert(1)')).toBeNull();
  });

  it('garde les fichiers du navigateur (version web)', () => {
    expect(safeFileValue('blob:https://site.test/1234')).toBe('blob:https://site.test/1234');
    expect(safeFileValue('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
  });
});

describe('ligne reçue du serveur', () => {
  it('vide un fichier qui ne vient pas d’un dossier partagé', () => {
    const media = fromRemoteRow('media', {
      id: 'm1',
      file: 'file:///var/mobile/Documents/escale/papers/passeport.jpg',
      thumbnail_file: 'https://exemple.test/pixel.gif',
    });
    expect(media.file).toBe('');
    expect(media.thumbnailFile).toBeNull();

    const ticket = fromRemoteRow('tickets', { id: 't1', file: '../../papers/x.pdf', barcode: 'abc' });
    expect(ticket.file).toBeNull();
    expect(ticket.barcode).toBeNull();

    const ok = fromRemoteRow('tickets', { id: 't2', file: 'tickets/billet.pdf', barcode: { format: 'qr', value: 'ABC' } });
    expect(ok.file).toBe('tickets/billet.pdf');
    expect(ok.barcode).toEqual({ format: 'qr', value: 'ABC' });
  });

  it('remet en forme les réactions, la pièce jointe et les lecteurs d’un message', () => {
    const message = fromRemoteRow('messages', {
      id: 'x',
      reactions: { '👍': ['u1', 7, null], '❤️': 5, '😂': 'u1' },
      attachment: { type: 'virus', refId: 'r' },
      read_by: ['u1', { toString: 1 }],
      media_file: 'chat/photo.jpg',
    });
    expect(message.reactions).toEqual({ '👍': ['u1'] });
    expect(message.attachment).toBeNull();
    expect(message.readBy).toEqual(['u1']);
    expect(message.mediaFile).toBe('chat/photo.jpg');

    expect(fromRemoteRow('messages', { id: 'y', reactions: 'oups', attachment: { type: 'album', refId: 'a1' } })).toMatchObject({
      reactions: {},
      attachment: { type: 'album', refId: 'a1' },
    });
  });

  it('ne garde d’un trajet que ce qui se montre, et rien s’il ne tient pas debout', () => {
    const from = { name: 'Paris', latitude: 48.86, longitude: 2.35, timezone: 'Europe/Paris' };
    const journey = { vehicle: 'train', from, to: { ...from, name: 'Lyon', latitude: 45.76 }, departsAt: '2027-05-12T08:00:00.000Z', arrivesAt: '2027-05-12T10:00:00.000Z' };
    const source = { startsAt: '2027-05-12T08:00:00.000Z', endsAt: null };
    const read = (attachment: unknown) => fromRemoteRow('messages', { id: 'z', attachment }).attachment;
    expect(read({ type: 'journey', refId: 'e1', journey: { ...journey, seat: '12A', from: { ...from, address: 'rue des Lilas' } }, source, pnr: 'QX4T8P' })).toEqual({
      type: 'journey',
      refId: 'e1',
      journey,
      source,
    });
    expect(read({ type: 'journey', refId: 'e1', journey, source: 'oups' })).toEqual({ type: 'journey', refId: 'e1', journey });
    expect(read({ type: 'journey', refId: 'e1', journey: { ...journey, arrivesAt: '2028-05-12T10:00:00.000Z' } })).toBeNull();
    expect(read({ type: 'journey', journey })).toBeNull();
  });

  it('retire d’une carte postale la photo qui désigne autre chose qu’un fichier partagé', () => {
    const postcard = fromRemoteRow('postcards', {
      id: 'p',
      front_file: 'postcards/recto.jpg',
      design: {
        front: {
          photos: [
            { photo: { file: 'postcards/ok.jpg' }, zoom: 1 },
            { photo: { file: '/var/mobile/Documents/escale/papers/passeport.jpg' }, zoom: 2 },
            { photo: null, zoom: 1 },
          ],
        },
        back: { message: 'Coucou' },
      },
      sends: [{ id: 's', recipientName: 'Lou', channel: 'messages', sentAt: '2026-01-01T00:00:00Z' }, 'x'],
    });
    const design = postcard.design as unknown as { front: { photos: { photo: unknown; zoom: number }[] }; back: unknown };
    expect(design.front.photos[0].photo).toEqual({ file: 'postcards/ok.jpg' });
    expect(design.front.photos[1]).toEqual({ photo: null, zoom: 2 });
    expect(design.back).toEqual({ message: 'Coucou' });
    expect(postcard.sends).toHaveLength(1);
    expect(postcard.frontFile).toBe('postcards/recto.jpg');
  });

  it('remet en forme rappels, parts, personnes prévues, envies et budget', () => {
    expect(fromRemoteRow('planEvents', { id: 'e', reminders: [{ id: 'r', offsetMinutes: 30, label: '30 min' }, { id: 4 }, null] }).reminders).toEqual([
      { id: 'r', offsetMinutes: 30, label: '30 min' },
    ]);
    expect(fromRemoteRow('expenses', { id: 'd', shares: [{ userId: 'u1', amountMinor: 500 }, { userId: 3, amountMinor: 1 }] }).shares).toEqual([
      { userId: 'u1', amountMinor: 500, weight: 1 },
    ]);
    expect(fromRemoteRow('trips', { id: 't', planned_guests: [{ id: 'g', name: 'Léa', extra: 1 }, 'x'] }).plannedGuests).toEqual([
      { id: 'g', name: 'Léa' },
    ]);
    const interests = fromRemoteRow('tripInterests', {
      id: 'i',
      wishes: [{ placeId: 'p', name: 'Lieu', latitude: 1, longitude: 2, addedAt: '2026-01-01T00:00:00Z' }, { placeId: 'q' }],
      ideas: 'oups',
      budget: { minMinor: -5, maxMinor: 10000 },
    });
    expect(interests.wishes).toHaveLength(1);
    expect(interests.ideas).toEqual([]);
    expect(interests.budget).toEqual({ minMinor: null, maxMinor: 10000 });
    expect(fromRemoteRow('tripInterests', { id: 'j', budget: null }).budget).toBeNull();
    const profile = { id: 'p', trip_budgets: JSON.parse('{"v1": {"minMinor": "x", "maxMinor": 5000, "note": 1}, "v2": 3, "__proto__": {"minMinor": 1, "maxMinor": 2}}') };
    expect(fromRemoteRow('profiles', profile).tripBudgets).toEqual({ v1: { minMinor: null, maxMinor: 5000 } });
    expect(fromRemoteRow('profiles', { id: 'p', trip_budgets: null }).tripBudgets).toEqual({});
    expect(fromRemoteRow('profiles', { id: 'p' })).not.toHaveProperty('tripBudgets');
  });

  it('vide un champ imbriqué à l’excès, qui bloquerait l’enregistrement du téléphone', () => {
    const deep = (): unknown => JSON.parse('['.repeat(8000) + ']'.repeat(8000));
    const row = { id: 'x', title: 'Film', edit: { a: deep() }, design: { front: deep() }, inconnu: deep() };
    expect(sanitizeRemoteRow('montages', row)).toEqual({ id: 'x', title: 'Film', edit: {}, design: null, inconnu: null });
    expect(sanitizeRemoteRow('postcards', { id: 'x', design: { front: deep() }, sends: [{ id: deep() }] })).toEqual({ id: 'x', design: {}, sends: [] });
    expect(sanitizeRemoteRow('tickets', { id: 'x', barcode: { format: deep() } })).toEqual({ id: 'x', barcode: null });
  });

  it('ne crée pas de champ absent', () => {
    expect(sanitizeRemoteRow('messages', { id: 'x' })).toEqual({ id: 'x' });
    expect(sanitizeRemoteRow('checklists', { id: 'c', sharedWith: ['u1', 3] })).toEqual({ id: 'c', sharedWith: ['u1'] });
  });
});
