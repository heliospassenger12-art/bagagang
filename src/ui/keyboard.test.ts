import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });

it('clavier : un seul réglage pour toute l’app (sur le site, « on-drag » referme le clavier dès qu’il s’ouvre)', () => {
  const wrong = files('src').filter((path) => /keyboardDismissMode=(?!\{KEYBOARD_DISMISS\})/.test(readFileSync(path, 'utf8')));
  expect(wrong).toEqual([]);
});
