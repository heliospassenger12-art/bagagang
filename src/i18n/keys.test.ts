/**
 * Garde-fou : chaque clé de texte écrite dans le code existe dans le dictionnaire français.
 * `t('…')` est déjà vérifié par TypeScript ; ce test couvre aussi les pluriels `tn('…')`
 * (dont la clé est une simple chaîne) et évite qu'un écran affiche une clé brute à l'utilisateur.
 */
import * as fs from 'fs';
import * as path from 'path';

import { fr } from './fr';

const SRC = path.resolve(__dirname, '..');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'i18n' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

function lookup(key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object' && part in (node as Record<string, unknown>)) {
      return (node as Record<string, unknown>)[part];
    }
    return undefined;
  }, fr);
}

describe('dictionnaire français', () => {
  const files = sourceFiles(SRC);
  const usages = files.flatMap((file) => {
    const source = fs.readFileSync(file, 'utf8');
    return Array.from(source.matchAll(/\b(tn?)\(\s*'([A-Za-z0-9_.]+)'/g), (match) => ({
      file: path.relative(SRC, file),
      plural: match[1] === 'tn',
      key: match[2],
    }));
  });

  it('l’utilisateur ne lit jamais l’ancien nom de l’app', () => {
    // « Escale » seul, avec sa majuscule : « 9 escales » reste un mot français.
    const old = files.filter((file) =>
      fs.readFileSync(file, 'utf8').split('\n').some((line) => !/^\s*(\/\/|\/?\*)/.test(line) && /(['"`>])(?:(?!\1).)*\b(Escale|ESCALE)\b/.test(line.replace(/\s\/\/.*$/, ''))),
    );
    expect(old.map((file) => path.relative(SRC, file))).toEqual([]);
    expect(JSON.stringify(fr)).not.toMatch(/\bEscale\b/);
  });

  it('trouve des clés à vérifier', () => {
    expect(usages.length).toBeGreaterThan(500);
  });

  it('contient chaque clé simple utilisée par t()', () => {
    const missing = usages.filter((usage) => !usage.plural && typeof lookup(usage.key) !== 'string');
    expect(missing).toEqual([]);
  });

  it('contient les deux formes (.one et .other) de chaque pluriel utilisé par tn()', () => {
    const missing = usages.filter(
      (usage) =>
        usage.plural &&
        (typeof lookup(`${usage.key}.one`) !== 'string' || typeof lookup(`${usage.key}.other`) !== 'string'),
    );
    expect(missing).toEqual([]);
  });
});
