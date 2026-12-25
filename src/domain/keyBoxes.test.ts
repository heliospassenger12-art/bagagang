/** Nouvelle clé d'un voyage : qui peut l'ouvrir, et surtout qui ne le peut pas. */
import { randomBytes } from 'node:crypto';

import { boxAddress, openBox, resolveKeys, sealBox, sealPrevious, type KeyStep } from './keyBoxes';
import { keyToText, newKey, sealText } from './sealing';

const random = (count: number) => new Uint8Array(randomBytes(count));
const TRIP = 'd4444444-4444-4444-8444-444444444444';
const ALICE = 'a1111111-1111-4111-8111-111111111111';
const BRUNO = 'b2222222-2222-4222-8222-222222222222';
const alice = newKey(random);
const bruno = newKey(random);
const keys = [newKey(random), newKey(random), newKey(random)];
const text = keys.map(keyToText);
const where = (epoch: number, userId = ALICE) => ({ tripId: TRIP, epoch, userId });
const steps: KeyStep[] = [1, 2].map((epoch) => ({
  epoch,
  previous: sealPrevious(keys[epoch - 1], keys[epoch], TRIP, epoch, random),
  created_at: `2030-01-0${epoch}T00:00:00Z`,
}));
const boxes = [1, 2].map((epoch) => ({ epoch, box: sealBox(keys[epoch], keys[epoch - 1], boxAddress(alice), where(epoch), random) }));
const who = { tripId: TRIP, userId: ALICE, selfKey: alice };

it('la destinataire ouvre son enveloppe', () => {
  expect(openBox(boxes[0].box, keys[0], alice, where(1))).toEqual(keys[1]);
});

it('la personne partie, qui a l’ancienne clé, n’ouvre pas l’enveloppe d’une autre', () => {
  expect(openBox(boxes[0].box, keys[0], bruno, where(1))).toBeNull();
  expect(resolveKeys(text[0], steps, boxes, { tripId: TRIP, userId: BRUNO, selfKey: bruno })).toMatchObject({ key: text[0], epoch: 0 });
  expect(resolveKeys(text[0], steps, boxes, { ...who, selfKey: bruno })).toMatchObject({ key: text[0], epoch: 0 });
});

it('le serveur ne fabrique pas de fausse enveloppe, ni n’en déplace une', () => {
  const fake = sealBox(newKey(random), newKey(random), boxAddress(alice), where(1), random);
  expect(openBox(fake, keys[0], alice, where(1))).toBeNull();
  expect(openBox(boxes[0].box, keys[0], alice, where(2))).toBeNull();
  expect(openBox(boxes[0].box, keys[0], alice, where(1, BRUNO))).toBeNull();
  expect(openBox(boxes[0].box, keys[0], alice, { ...where(1), tripId: BRUNO })).toBeNull();
});

it('une adresse piégée (nulle) est refusée des deux côtés', () => {
  const zero = keyToText(new Uint8Array(32));
  expect(() => sealBox(keys[1], keys[0], zero, where(1), random)).toThrow();
  const trap = sealText(`${zero}bg2:AAAA`, keys[0], `bagagang/2/key_box/${ALICE}/${TRIP}/1`, random);
  expect(openBox(trap, keys[0], alice, where(1))).toBeNull();
});

it('deux changements manqués : on rattrape tout, et on garde les anciennes clés', () => {
  expect(resolveKeys(text[0], steps, boxes, who)).toEqual({
    key: text[2],
    epoch: 2,
    old: [
      { key: text[1], until: '2030-01-02T00:00:00Z' },
      { key: text[0], until: '2030-01-01T00:00:00Z' },
    ],
  });
});

it('nouveau venu avec la dernière clé : son numéro est retrouvé, l’ancien contenu aussi', () => {
  expect(resolveKeys(text[2], steps, [], who)).toMatchObject({ epoch: 2, old: [{ key: text[1] }, { key: text[0] }] });
});

it('une enveloppe qui mène à une autre clé que celle annoncée est ignorée', () => {
  const wrong = [{ epoch: 1, box: sealBox(newKey(random), keys[0], boxAddress(alice), where(1), random) }, boxes[1]];
  expect(resolveKeys(text[0], steps, wrong, who)).toEqual({ key: text[0], epoch: 0, old: [] });
});
