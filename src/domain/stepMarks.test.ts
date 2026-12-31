import { randomBytes } from 'crypto';

import { base64ToBytes } from './bytes';
import { openCard, openCardSteps, pickCard, roomInCard, sealCard } from './sealing';
import { carried, MAX_MARKS, openMarks, sealMarks, stepKeys } from './stepMarks';
import type { StepMark } from './stepVoices';

const random = (count: number) => new Uint8Array(randomBytes(count));
const KEY = random(32);
const [LEA, BRUNO] = ['a1111111-1111-4111-8111-111111111111', 'b2222222-2222-4222-8222-222222222222'];
const step = (n: number) => `e0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const at = (minute: number) => new Date(Date.UTC(2027, 4, 10, 9, minute, 7, 123)).toISOString();

const yes: StepMark = { eventId: step(1), voice: { answer: { going: true, at: at(1) } } };
const no: StepMark = { eventId: step(2), voice: { answer: { going: false, at: at(2) } } };
const move: StepMark = { eventId: step(3), voice: { move: { startsAt: at(30), base: at(10), from: at(20), at: at(3) } } };
const both: StepMark = { eventId: step(4), voice: { ...yes.voice, ...move.voice } };
const all = [yes, no, move, both];
const ids = all.map((mark) => mark.eventId);
const sizeOf = (text: string) => base64ToBytes(text)!.length;

it('ce qui est écrit se relit, pour les étapes que l’on connaît', () => {
  const text = sealMarks(all, stepKeys(KEY), BRUNO, random, 5000);
  const read = openMarks(text, stepKeys(KEY), BRUNO, [...ids, step(99)]);
  expect(Object.fromEntries(read!)).toEqual(Object.fromEntries(all.map(({ eventId, voice }) => [eventId, voice])));
  expect(openMarks(text, stepKeys(KEY), BRUNO, [step(2)])).toEqual(new Map([[step(2), no.voice]]));
});

it('sans l’étape, sans la clé du voyage, ou dans la carte d’un autre : rien', () => {
  const text = sealMarks(all, stepKeys(KEY), BRUNO, random, 5000);
  expect(openMarks(text, stepKeys(KEY), BRUNO, [step(5), step(6)])?.size).toBe(0);
  expect(openMarks(text, stepKeys(random(32)), BRUNO, ids)?.size).toBe(0);
  expect(openMarks(text, stepKeys(KEY), LEA, ids)?.size).toBe(0);
});

it('le nombre de marques ne se voit pas, et rien ne reste d’une écriture à l’autre', () => {
  const none = sealMarks([], stepKeys(KEY), BRUNO, random, 5000);
  const some = sealMarks(all, stepKeys(KEY), BRUNO, random, 5000);
  expect(sizeOf(some)).toBe(sizeOf(none));
  expect(openMarks(none, stepKeys(KEY), BRUNO, ids)?.size).toBe(0);
  const pieces = (text: string) => {
    const bytes = Buffer.from(base64ToBytes(text)!);
    return Array.from({ length: (bytes.length - 24) / 55 }, (_, index) => bytes.subarray(24 + index * 55, 32 + index * 55).toString('hex'));
  };
  const again = sealMarks(all, stepKeys(KEY), BRUNO, random, 5000);
  expect(pieces(some)).toHaveLength(8);
  expect(pieces(again).filter((piece) => pieces(some).includes(piece))).toEqual([]);
  // Mélangées : l'ordre ne dit pas lesquelles sont vraies.
  expect(pieces(some)).toEqual([...pieces(some)].sort());
});

it('au-delà de la place : les premières ; pas la place du tout : rien', () => {
  const many = Array.from({ length: 80 }, (_, n) => ({ eventId: step(n), voice: yes.voice }));
  const every = many.map((mark) => mark.eventId);
  const read = openMarks(sealMarks(many, stepKeys(KEY), BRUNO, random, 9000), stepKeys(KEY), BRUNO, every);
  expect([...read!.keys()]).toEqual(every.slice(0, MAX_MARKS));
  expect(openMarks(sealMarks(many, stepKeys(KEY), BRUNO, random, 2000), stepKeys(KEY), BRUNO, every)?.size).toBe(24);
  expect(sealMarks(many, stepKeys(KEY), BRUNO, random, 200)).toBe('');
});

it('abîmé, ou une heure impossible : laissé de côté', () => {
  const keys = stepKeys(KEY);
  for (const wrong of [undefined, null, 7, '', 'pas du base64', 'AAAA']) expect(openMarks(wrong, keys, BRUNO, ids)).toBeNull();
  const text = sealMarks([yes], keys, BRUNO, random, 5000);
  const cut = Buffer.from(base64ToBytes(text)!);
  for (let i = 24; i < cut.length; i += 1) if ((i - 24) % 55 >= 8) cut[i] ^= 1;
  expect(openMarks(cut.toString('base64'), keys, BRUNO, ids)?.size).toBe(0);
  const far: StepMark = { eventId: step(1), voice: { ...yes.voice, move: { ...move.voice.move!, startsAt: '9999-01-01T00:00:00.000Z' } } };
  expect(openMarks(sealMarks([far], keys, BRUNO, random, 5000), keys, BRUNO, ids)?.get(step(1))).toEqual(yes.voice);
  // On le sait avant d'écrire : ce qui ne se relira pas n'est pas tenu pour dit.
  expect(carried(far.voice)).toEqual(yes.voice);
  for (const mark of all) expect(carried(mark.voice)).toEqual(mark.voice);
});

it('dans la carte : une ancienne version lit le reste, et la base accepte toujours la taille', () => {
  const wide = '🎒'.repeat(60);
  const contacts = {
    ...pickCard({ name: wide, color: '#F2603F', last_name: wide, phone: '+336111111111111', email: `${'a'.repeat(242)}@exemple.fr`, paypal_me: 'a'.repeat(60), avatar: `1${'a'.repeat(38)}` }),
    box: 'a'.repeat(64),
  };
  const many = Array.from({ length: 80 }, (_, n) => ({ eventId: step(n), voice: both.voice }));
  for (const card of [contacts, pickCard({ name: 'Léa', color: '#F2603F' })]) {
    const steps = sealMarks(many, stepKeys(KEY), LEA, random, roomInCard(card));
    const sealed = sealCard({ ...card, steps }, 'voyage', LEA, KEY, random);
    expect(sealed.length).toBeLessThanOrEqual(8000);
    expect(openCard(sealed, 'voyage', LEA, KEY)).toEqual(openCard(sealCard(card, 'voyage', LEA, KEY, random), 'voyage', LEA, KEY));
    const read = openMarks(openCardSteps(sealed, 'voyage', LEA, KEY)?.steps, stepKeys(KEY), LEA, many.map((mark) => mark.eventId));
    expect(read!.size).toBe(MAX_MARKS);
  }
  expect(openCardSteps('bg2:xx', 'voyage', LEA, KEY)).toBeNull();
});
