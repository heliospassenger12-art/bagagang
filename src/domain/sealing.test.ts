import { randomBytes } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import { PLAIN_LOOK, writeAvatar } from './avatar/options';
import {
  CLEAR_COLUMNS,
  drawBytes,
  fileKey,
  formatRecoveryCode,
  isBareCard,
  keyFromText,
  keyToText,
  NEUTRAL_VALUES,
  newKey,
  newRecoveryCode,
  openCard,
  openJson,
  openKeyring,
  openRow,
  openText,
  parseRecoveryCode,
  pickCard,
  readOwnCard,
  sealCard,
  sealJson,
  sealKeyring,
  sealRow,
  sealText,
  unsealedWritable,
  withoutAvatar,
} from './sealing';

const random = (count: number) => new Uint8Array(randomBytes(count));
const KEY = newKey(random);
const TRIP = 'd4444444-4444-4444-8444-444444444444';
const ALICE = 'a1111111-1111-4111-8111-111111111111';
const at = '2027-01-10T10:00:00.000Z';

const expense = {
  id: 'e1000000-0000-4000-8000-000000000001', trip_id: TRIP, owner_id: ALICE, visibility: 'group', shared_with: [],
  created_at: at, updated_at: at, kind: 'expense', title: 'Dîner secret', amount_minor: 4250, currency: 'CHF', rate_to_base: 1.07,
  paid_by: 'b2222222-2222-4222-8222-222222222222', split_mode: 'equal', shares: [{ userId: ALICE, amountMinor: 4250, weight: 1 }],
  category: 'food', date: '2027-01-10', note: 'chez Paul 🍷',
};

describe('textes chiffrés', () => {
  it('aller et retour, émojis compris', () => {
    const sealed = sealText('Bonjour 🍷', KEY, 'x', random);
    expect(sealed).toMatch(/^bg2:/);
    expect(openText(sealed, KEY, 'x')?.trimEnd()).toBe('Bonjour 🍷');
  });

  it('illisible avec une autre clé, un autre contexte, ou un seul octet changé', () => {
    const sealed = sealText('secret', KEY, 'x', random);
    expect(openText(sealed, newKey(random), 'x')).toBeNull();
    expect(openText(sealed, KEY, 'y')).toBeNull();
    const at40 = sealed[40] === 'A' ? 'B' : 'A';
    expect(openText(sealed.slice(0, 40) + at40 + sealed.slice(41), KEY, 'x')).toBeNull();
    for (const bad of [null, undefined, '', 'bg2:', 'bg2:AAAA', 'secret', 42]) expect(openText(bad, KEY, 'x')).toBeNull();
  });

  it('deux textes courts ont la même taille, et le même texte donne deux résultats différents', () => {
    expect(sealText('oui', KEY, 'x', random)).toHaveLength(sealText('non merci', KEY, 'x', random).length);
    expect(sealText('oui', KEY, 'x', random)).not.toBe(sealText('oui', KEY, 'x', random));
  });

  it('un contenu imbriqué à l’excès est illisible, comme un contenu abîmé', () => {
    const deep = '['.repeat(8000) + ']'.repeat(8000);
    expect(openJson(sealText(`{"a":${deep}}`, KEY, 'x', random), KEY, 'x')).toBeNull();
    expect(openJson(sealJson({ a: [{ b: { c: [1] } }] }, KEY, 'x', random), KEY, 'x')).toEqual({ a: [{ b: { c: [1] } }] });
  });

  it('refuse un tirage au sort en panne', () => {
    expect(() => drawBytes((count) => new Uint8Array(count), 32)).toThrow();
    expect(() => drawBytes(() => new Uint8Array(3).fill(7), 32)).toThrow();
  });
});

describe('lignes', () => {
  it('rien du contenu ne reste en clair, et tout revient', () => {
    const sealed = sealRow('expenses', expense, KEY, random);
    // Le texte chiffré est aléatoire : trois lettres comme « CHF » peuvent y tomber par hasard. On le regarde à part, avec les mots longs.
    const { sealed: cipher, ...clear } = sealed;
    for (const secret of ['Dîner', '4250', 'CHF', 'Paul', '2027-01-10"', 'b2222222', 'food']) expect(JSON.stringify(clear)).not.toContain(secret);
    expect(typeof cipher).toBe('string');
    const written = Buffer.from(String(cipher), 'base64').toString('latin1') + String(cipher);
    for (const secret of ['Dîner', 'amount_minor', 'b2222222', '2027-01-10"']) expect(written).not.toContain(secret);
    expect(openRow('expenses', sealed, KEY)).toEqual(expense);
  });

  it('une ligne ne peut être recopiée ni dans une autre, ni dans une autre table, ni dans un autre voyage', () => {
    const sealed = sealRow('expenses', expense, KEY, random);
    expect(openRow('expenses', { ...sealed, id: 'autre' }, KEY)).toBeNull();
    expect(openRow('expenses', { ...sealed, trip_id: 'autre' }, KEY)).toBeNull();
    expect(openRow('tickets', sealed, KEY)).toBeNull();
    expect(openRow('expenses', { ...sealed, sealed: null }, KEY)).toBeNull();
  });

  it('le contenu chiffré ne peut pas changer les accès, et le serveur ne peut pas glisser un contenu', () => {
    const forged = sealRow('checklists', { id: '1', trip_id: TRIP, title: 'A' }, KEY, random);
    const opened = openRow('checklists', { ...forged, owner_id: ALICE, title: 'glissé', visibility: 'private' }, KEY);
    expect(opened).toMatchObject({ owner_id: ALICE, title: 'A', visibility: 'private' });
  });

  it('une colonne inconnue est chiffrée, pas montrée', () => {
    const sealed = sealRow('tickets', { id: '1', trip_id: TRIP, surprise: 'visible ?' }, KEY, random);
    expect(sealed.surprise).toBeUndefined();
    // À l'arrivée, elle est laissée de côté : personne ne glisse un champ imprévu dans l'app des autres.
    expect(openRow('tickets', sealed, KEY)).not.toBeNull();
    expect(openRow('tickets', sealed, KEY)).not.toHaveProperty('surprise');
  });

  it('auteur, devise et fichiers : en clair pour la base, mais impossibles à changer sans la clé', () => {
    const message = { id: 'm1', trip_id: TRIP, sender_id: ALICE, text: 'Oui', media_file: 'chat/a.jpg' };
    const sealed = sealRow('messages', message, KEY, random);
    expect(openRow('messages', sealed, KEY)).toMatchObject({ sender_id: ALICE, text: 'Oui' });
    expect(openRow('messages', { ...sealed, sender_id: 'pirate' }, KEY)).toBeNull();
    expect(openRow('messages', { ...sealed, media_file: 'chat/b.jpg' }, KEY)).toBeNull();
    // Réactions et « lu » restent libres : la base les modifie elle-même.
    expect(openRow('messages', { ...sealed, read_by: ['x'] }, KEY)).toMatchObject({ text: 'Oui' });
  });

  it('un contenu que les autres refuseraient ne part pas', () => {
    expect(() => sealRow('messages', { id: 'm1', trip_id: TRIP, sender_id: ALICE, kind: 'inconnu' }, KEY, random)).toThrow('contenu refusé');
  });

  it('la base laisse passer exactement les colonnes prévues (déclencheur require_sealed)', () => {
    const sql = fs.readFileSync(path.resolve(__dirname, '../../supabase/schema.sql'), 'utf8');
    for (const table of Object.keys(CLEAR_COLUMNS).filter((name) => name !== 'profiles')) {
      expect(sql).toContain(`('${table}', '${unsealedWritable(table).join(' ')}')`);
    }
  });

  it('personnes prévues : identifiant en clair, prénom chiffré un par un', () => {
    const trip = { id: TRIP, name: 'Lyon', created_by: ALICE, planned_guests: [{ id: 'g1', name: 'Zoé' }, { id: 'g2', name: 'Tom' }] };
    const sealed = sealRow('trips', trip, KEY, random);
    expect(JSON.stringify(sealed)).not.toMatch(/Zoé|"Tom|Lyon"/);
    // La base retire la place de Zoé : Tom reste lisible.
    const left = { ...sealed, planned_guests: (sealed.planned_guests as unknown[]).slice(1) };
    expect(openRow('trips', left, KEY)).toMatchObject({ name: 'Lyon', planned_guests: [{ id: 'g2', name: 'Tom' }] });
  });

  it('carte postale : seuls les chemins des photos restent en clair', () => {
    const design = { message: 'Bisous', front: { photos: [{ photo: { file: 'postcards/a.jpg', caption: 'nous' } }, { photo: null }] } };
    const sealed = sealRow('postcards', { id: '1', trip_id: TRIP, design }, KEY, random);
    expect(sealed.design).toEqual({ front: { photos: [{ photo: { file: 'postcards/a.jpg' } }] } });
    expect(openRow('postcards', sealed, KEY)?.design).toEqual(design);
  });

  it('personne ne fabrique un message « système »', () => {
    const sealed = sealRow('messages', { id: '1', trip_id: TRIP, kind: 'system', text: 'x' }, KEY, random);
    expect(openRow('messages', sealed, KEY)?.kind).toBe('text');
  });
});

describe('clés', () => {
  it('une clé passe dans une adresse', () => {
    expect(keyToText(KEY)).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(keyFromText(keyToText(KEY))).toEqual(KEY);
    for (const bad of ['', 'abc', null, `${keyToText(KEY)}A`]) expect(keyFromText(bad)).toBeNull();
  });

  it('chaque fichier a sa clé', () => {
    expect(fileKey(KEY, 'a')).not.toEqual(fileKey(KEY, 'b'));
    expect(fileKey(KEY, 'a')).toEqual(fileKey(KEY, 'a'));
  });

  it('code de secours : se recopie avec tirets, espaces et minuscules', () => {
    const code = newRecoveryCode(random);
    expect(code).toHaveLength(24);
    expect(parseRecoveryCode(` ${formatRecoveryCode(code).toLowerCase()} `)).toBe(code);
    expect(parseRecoveryCode(code.slice(1))).toBeNull();
    expect(parseRecoveryCode(`${code.slice(1)}0`)).toBeNull();
  });

  it('le trousseau ne s’ouvre qu’avec le bon code et pour la bonne personne', () => {
    const code = newRecoveryCode(random);
    const keyring = { self: keyToText(KEY), trips: { [TRIP]: keyToText(newKey(random)) } };
    const sealed = sealKeyring(keyring, code, ALICE, random);
    expect(openKeyring(sealed, code, ALICE)).toMatchObject(keyring);
    expect(openKeyring(sealed, newRecoveryCode(random), ALICE)).toBeNull();
    expect(openKeyring(sealed, code, TRIP)).toBeNull();
  });
});

it('carte d’une personne : liée à la personne et au voyage, que du texte', () => {
  const card = pickCard({ name: 'Alice', color: '#F2603F', phone: '+33600000000', email: null, is_simulated: false });
  const sealed = sealCard({ ...card, admin: true, last_name: 12 }, TRIP, ALICE, KEY, random);
  expect(openCard(sealed, TRIP, ALICE, KEY)).toEqual({
    name: 'Alice', color: '#F2603F', phone: '+33600000000', email: null, last_name: null, paypal_me: null, avatar: null,
  });
  expect(openCard(sealed, TRIP, TRIP, KEY)).toBeNull();
});

it('carte trafiquée : ce que la base aurait refusé n’entre pas', () => {
  const open = (card: Record<string, unknown>) => openCard(sealCard({ name: 'Alice', ...card }, TRIP, ALICE, KEY, random), TRIP, ALICE, KEY);
  // La couleur finit dans le dessin de l'avatar : fausse, elle MANQUE, et celle de la base reste.
  for (const color of ["#F00'/><image href='https://exemple.fr/x'/>", 'url(https://exemple.fr/x)', 'red', '#F00', '', null, 12, {}]) {
    expect(open({ color })).not.toHaveProperty('color');
    expect(readOwnCard({ name: 'Alice', color })).not.toHaveProperty('color');
  }
  expect(open({ color: '#f2603F' })?.color).toBe('#f2603F');
  const wrong = { phone: '+33 6;ext=1', email: 'Alice@Exemple.fr', paypal_me: '../autre', last_name: 'x'.repeat(41) };
  expect(open(wrong)).toMatchObject({ phone: null, email: null, paypal_me: null, last_name: null });
  const right = { phone: '+33600000000', email: 'alice@exemple.fr', paypal_me: 'alice.m', last_name: 'Martin' };
  expect(open(right)).toMatchObject(right);
  // Un prénom impossible : la carte entière est écartée. Soixante émojis, eux, sont soixante signes.
  expect(open({ name: 'x'.repeat(61) })).toBeNull();
  expect(open({ name: '   ' })).toBeNull();
  expect(open({ name: '🎒'.repeat(60) })?.name).toHaveLength(120);
});

describe('avatar : dans la carte chiffrée, et nulle part ailleurs', () => {
  const recipe = writeAvatar(PLAIN_LOOK);
  const open = (card: Record<string, unknown>) => openCard(sealCard({ name: 'Alice', ...card }, TRIP, ALICE, KEY, random), TRIP, ALICE, KEY);

  it('se relit dans la carte ; autre chose qu’une recette devient « pas d’avatar »', () => {
    expect(open(pickCard({ name: 'Alice', avatar: recipe }))?.avatar).toBe(recipe);
    expect(open({ avatar: '<svg onload=alert(1)>' })?.avatar).toBeNull();
    expect(open({ avatar: 'https://exemple.fr/photo.png' })?.avatar).toBeNull();
    expect(open({ avatar: { toString: 1 } })?.avatar).toBeNull();
  });

  it('une carte écrite avant les avatars n’en dit rien : celui que l’on connaît reste', () => {
    expect(open({ phone: '+33600000000' })).not.toHaveProperty('avatar');
    expect(readOwnCard({ name: 'Alice', phone: '+33600000000' })).not.toHaveProperty('avatar');
    expect(readOwnCard({ name: 'Alice', avatar: null })).toMatchObject({ avatar: null });
  });

  it('un avatar seul suffit à remplir une carte', () => {
    expect(isBareCard(pickCard({ name: 'Alice', color: '#F2603F' }))).toBe(true);
    expect(isBareCard(pickCard({ name: 'Alice', avatar: recipe }))).toBe(false);
  });

  it('la table « users » n’a pas de colonne pour lui', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../../supabase/schema.sql'), 'utf8');
    expect(/create table (?:if not exists )?users \(\n([\s\S]*?)\n\);/.exec(sql)?.[1]).not.toMatch(/^ *avatar /m);
    expect(withoutAvatar({ name: 'Alice', avatar: recipe })).toEqual({ name: 'Alice' });
  });
});

describe('accord avec la base (supabase/schema.sql)', () => {
  const sql = fs.readFileSync(path.join(__dirname, '../../supabase/schema.sql'), 'utf8');

  it.each(Object.keys(CLEAR_COLUMNS))('%s : chaque colonne est classée, en clair ou avec une valeur neutre', (table) => {
    const body = new RegExp(`create table (?:if not exists )?${table} \\(\\n([\\s\\S]*?)\\n\\);`).exec(sql)?.[1] ?? '';
    const columns = [...body.matchAll(/^ {2}([a-z][a-z0-9_]*) +(?!key|\()/gm)]
      .map((match) => match[1])
      .filter((name) => !['check', 'primary', 'unique', 'constraint', 'foreign'].includes(name));
    expect(columns.length).toBeGreaterThan(4);
    const neutral = Object.keys(NEUTRAL_VALUES[table]({}));
    const clear = CLEAR_COLUMNS[table];
    expect(columns.filter((name) => !clear.includes(name) && !neutral.includes(name))).toEqual([]);
    expect(neutral.filter((name) => clear.includes(name) || !columns.includes(name))).toEqual([]);
    expect(clear.filter((name) => !columns.includes(name) && name !== 'synced_at' && name !== 'sealed')).toEqual([]);
  });
});
