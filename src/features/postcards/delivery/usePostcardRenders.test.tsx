/**
 * Images finales d'une carte : jamais enregistrées sans les polices dont la carte a besoin.
 * Le hook est rendu pour de vrai ; les polices, le réseau, la capture et le service sont simulés.
 */
import { act, createElement, createRef, useEffect } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { createBlankDesign, type PostcardDesign } from '@/domain/postcards';
import type { Postcard } from '@/domain/types';

import type { PostcardCaptureHandle, PostcardFontsState } from '../render';
import { usePostcardRenders, type PostcardRenders } from './usePostcardRenders';

let mockFontsState: PostcardFontsState = 'loading';
const mockLoadFonts = jest.fn();
jest.mock('../render', () => ({
  usePostcardFontsState: () => mockFontsState,
  loadPostcardFonts: () => mockLoadFonts(),
}));
jest.mock('@/services/capture', () => ({ canCaptureViews: true }));
let mockOffline = false;
jest.mock('@/services/network', () => ({ useIsOffline: () => mockOffline }));
/** Polices au moment de chaque enregistrement. */
const mockSaved: PostcardFontsState[] = [];
jest.mock('@/services/postcardDelivery', () => ({
  hasPostcardRenders: async () => false,
  savePostcardRenders: async () => {
    mockSaved.push(mockFontsState);
  },
}));

const AT = '2027-05-01T10:00:00.000Z';

function postcardOf(design: PostcardDesign): Postcard {
  return {
    id: 'card-1',
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    title: 'Rome',
    design,
    frontFile: null,
    backFile: null,
    sends: [],
    ownerId: 'me',
    visibility: 'private',
    sharedWith: [],
  };
}

/** Message au verso, dans la police par défaut (Caveat, embarquée). */
function writtenDesign(): PostcardDesign {
  const design = createBlankDesign();
  design.back.message = 'Bons baisers de Rome !';
  return design;
}

/** Aucune écriture : ni texte, ni cachet. N'utilise aucune police embarquée. */
function silentDesign(): PostcardDesign {
  const design = createBlankDesign();
  design.back.postmark.enabled = false;
  return design;
}

let captures = 0;
let captureWorks = true;
const stageRef = createRef<PostcardCaptureHandle | null>() as { current: PostcardCaptureHandle | null };
stageRef.current = {
  capture: async (side: string) => {
    captures += 1;
    return captureWorks ? `/tmp/${side}.jpg` : null;
  },
} as unknown as PostcardCaptureHandle;

let renders: PostcardRenders;
function keep(value: PostcardRenders) {
  renders = value;
}

interface ProbeProps {
  postcard: Postcard;
  design: PostcardDesign;
  onRenders: (value: PostcardRenders) => void;
}
function Probe({ postcard, design, onRenders }: ProbeProps) {
  const result = usePostcardRenders(postcard, design, 'me', true, stageRef);
  useEffect(() => onRenders(result));
  return null;
}

let root: Root;
async function show(design: PostcardDesign) {
  await act(async () => {
    root.render(createElement(Probe, { postcard: postcardOf(design), design, onRenders: keep }));
  });
}
/** Laisse passer le temps (minuteries) puis les promesses en attente. */
async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  mockFontsState = 'loading';
  mockOffline = false;
  mockSaved.length = 0;
  mockLoadFonts.mockClear();
  captures = 0;
  captureWorks = true;
  root = createRoot();
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  jest.useRealTimers();
});

describe('usePostcardRenders et les polices', () => {
  it('n’enregistre rien tant que les polices manquent, le dit, puis fabrique tout seul quand elles arrivent', async () => {
    const design = writtenDesign();
    await show(design);
    await wait(10_000);
    // Polices encore en route : on attend, sans rien fabriquer.
    expect(renders.status).toBe('preparing');
    expect(captures).toBe(0);

    // Échec (ou délai dépassé) : statut « échec » avec la bonne explication, toujours rien d'enregistré.
    mockFontsState = 'failed';
    await show(design);
    await wait(10_000);
    expect(renders.status).toBe('failed');
    expect(renders.fontsMissing).toBe(true);
    expect(captures).toBe(0);
    expect(mockSaved).toEqual([]);
    // L'image « recto + verso » n'est pas fabriquée non plus.
    await expect(renders.captureCombined()).resolves.toBeNull();

    // Les polices arrivent : nouvelle tentative automatique, avec elles.
    mockFontsState = 'ready';
    await show(design);
    await wait(10_000);
    expect(mockSaved).toEqual(['ready']);
    expect(renders.status).toBe('ready');
    expect(renders.fontsMissing).toBe(false);
  });

  it('une carte sans police embarquée n’attend pas les polices', async () => {
    mockFontsState = 'failed';
    await show(silentDesign());
    await wait(10_000);
    expect(mockSaved).toEqual(['failed']);
    expect(renders.status).toBe('ready');
  });

  it('« Refaire les images » et le retour du réseau relancent le chargement des polices', async () => {
    mockFontsState = 'failed';
    mockOffline = true;
    const design = writtenDesign();
    await show(design);
    await wait(100);
    expect(mockLoadFonts).not.toHaveBeenCalled();

    mockOffline = false;
    await show(design);
    expect(mockLoadFonts).toHaveBeenCalledTimes(1);

    await act(async () => {
      renders.retry();
    });
    expect(mockLoadFonts).toHaveBeenCalledTimes(2);
    expect(mockSaved).toEqual([]);
  });

  it('garde une seule tentative automatique par dessin', async () => {
    mockFontsState = 'ready';
    captureWorks = false;
    const design = writtenDesign();
    await show(design);
    await wait(10_000);
    expect(renders.status).toBe('failed');
    // Un échec de capture n'est pas un manque de polices.
    expect(renders.fontsMissing).toBe(false);
    const tries = captures;
    await show(design);
    await wait(10_000);
    expect(captures).toBe(tries);
    expect(mockSaved).toEqual([]);
  });
});
