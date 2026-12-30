import { usePreventRemove } from 'expo-router';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { confirm } from '@/ui/confirm';

import { leaveUnsaved, useUnsavedGuard } from './useUnsavedGuard';

jest.mock('expo-router', () => ({ usePreventRemove: jest.fn() }));
jest.mock('@/ui/confirm', () => ({ confirm: jest.fn() }));

const asked = confirm as jest.Mock;
/** Ce que le routeur a reçu en dernier : retient-on l'écran, et que fait-on quand on essaie de partir ? */
const held = () => (usePreventRemove as jest.Mock).mock.lastCall as [boolean, (event: { repeat: () => void }) => void];

const roots: Root[] = [];
beforeEach(() => {
  jest.clearAllMocks();
  asked.mockResolvedValue(false);
});
afterEach(async () => {
  for (const root of roots.splice(0)) await act(async () => root.unmount());
});

/** Un formulaire ouvert avec « Louvre » déjà écrit. */
async function form() {
  const result = { current: null as unknown as ReturnType<typeof useUnsavedGuard> };
  function Form({ values }: { values: string[] }) {
    const guard = useUnsavedGuard(values);
    result.current = guard;
    return null;
  }
  const root = createRoot();
  roots.push(root);
  const write = (...values: string[]) => act(async () => root.render(createElement(Form, { values })));
  await write('Louvre', '');
  return { result, write };
}

describe('formulaire quitté avant d’enregistrer', () => {
  it('rien d’écrit : on sort sans question ; quelque chose d’écrit : la question, puis on reste ou on part', async () => {
    const hook = await form();
    expect(held()[0]).toBe(false);
    await hook.write('Louvre', 'entrée 9 h');
    expect(held()[0]).toBe(true);

    const repeat = jest.fn();
    await act(async () => held()[1]({ repeat }));
    expect(asked).toHaveBeenCalledTimes(1);
    expect(repeat).not.toHaveBeenCalled();

    asked.mockResolvedValue(true);
    await act(async () => held()[1]({ repeat }));
    expect(repeat).toHaveBeenCalledTimes(1);
  });

  it('revenir au texte de départ : plus rien à perdre', async () => {
    const hook = await form();
    await hook.write('Louvre et Orsay', '');
    await hook.write('Louvre', '');
    expect(held()[0]).toBe(false);
  });

  it('enregistré : on sort sans question, même avant le prochain affichage ; un échec reprend la garde', async () => {
    const hook = await form();
    await hook.write('Louvre', 'entrée 9 h');
    const before = held()[1];
    const repeat = jest.fn();
    await act(async () => {
      hook.result.current.setSaving(true);
      before({ repeat });
    });
    expect(asked).not.toHaveBeenCalled();
    expect(repeat).toHaveBeenCalledTimes(1);
    await act(async () => hook.result.current.setSaving(false));
    expect(held()[0]).toBe(true);
    await act(async () => held()[1]({ repeat }));
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it('flèche d’une fiche en cours de modification : la même question, sans changer d’écran', async () => {
    const hook = await form();
    const leave = jest.fn();
    await act(async () => hook.result.current.askFirst(leave));
    expect([asked.mock.calls.length, leave.mock.calls.length]).toEqual([0, 1]);

    const other = await form();
    await other.write('Louvre', 'entrée 9 h');
    await act(async () => other.result.current.askFirst(leave));
    expect([asked.mock.calls.length, leave.mock.calls.length]).toEqual([1, 1]);
  });

  it('départ voulu (voyage supprimé) : aucune question', async () => {
    const hook = await form();
    await hook.write('autre', '');
    const repeat = jest.fn();
    leaveUnsaved();
    await act(async () => held()[1]({ repeat }));
    expect([asked.mock.calls.length, repeat.mock.calls.length]).toEqual([0, 1]);
  });
});
