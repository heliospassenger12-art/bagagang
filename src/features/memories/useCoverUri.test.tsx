/**
 * Couverture d'un dossier Souvenirs : si la photo ne se charge pas, on revient à l'illustration
 * du voyage (adresse `null`) au lieu d'un cadre gris vide. Une autre photo est de nouveau essayée.
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'test-renderer';

import type { TripCover } from '@/domain/memories';
import type { MediaItem } from '@/domain/types';

import { useCoverUri } from './useCoverUri';

jest.mock('@/features/common/useLocalFileUri', () => ({ useFilesArrival: () => undefined }));
jest.mock('@/services/files', () => ({
  uriFor: (path: string | null | undefined) => (path ? `file:///app/${path}` : null),
}));

function cover(file: string): TripCover {
  return { file, media: { id: file } as MediaItem };
}

type Seen = { uri: string | null; onError: () => void };
let current: Seen;
const report = (seen: Seen) => {
  current = seen;
};
function Probe({ value, onSeen }: { value: TripCover | undefined; onSeen: (seen: Seen) => void }) {
  onSeen(useCoverUri(value));
  return null;
}

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
});

async function show(value: TripCover | undefined) {
  await act(async () => {
    root.render(createElement(Probe, { value, onSeen: report }));
  });
}

test('sans photo : illustration du voyage', async () => {
  await show(undefined);
  expect(current.uri).toBeNull();
});

test('photo qui se charge : elle est affichée', async () => {
  await show(cover('albums/a.jpg'));
  expect(current.uri).toBe('file:///app/albums/a.jpg');
});

test('photo en erreur : retour à l’illustration, puis une nouvelle photo est essayée', async () => {
  await show(cover('albums/a.jpg'));
  await act(async () => {
    current.onError();
  });
  expect(current.uri).toBeNull();
  await show(cover('albums/b.jpg'));
  expect(current.uri).toBe('file:///app/albums/b.jpg');
});
