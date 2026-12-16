/**
 * Fait une page web de la politique de confidentialité (docs/legal/CONFIDENTIALITE.md) pour la version web.
 *
 *   node scripts/legal-page.mjs [dossier de sortie, par défaut dist]
 *
 * Apple demande un lien public vers cette politique. Par prudence, la page n'est PAS écrite tant qu'il reste
 * un « À COMPLÉTER » : rien d'inachevé n'est mis en ligne. Les lignes « > » (notes internes) sont ignorées.
 * Aucune dépendance : un petit convertisseur Markdown suffit pour ce fichier (titres, listes, tableaux, gras).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = 'docs/legal/CONFIDENTIALITE.md';

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (text) =>
  escape(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
const cells = (row) => row.slice(1, -1).split('|').map((cell) => cell.trim());

export function markdownToHtml(markdown) {
  const out = [];
  let paragraph = [];
  let list = false;
  let table = null;
  const flush = () => {
    if (paragraph.length) out.push(`<p>${inline(paragraph.join(' '))}</p>`);
    paragraph = [];
    if (list) out.push('</ul>');
    list = false;
    if (table) out.push(`<table>${table.join('')}</table>`);
    table = null;
  };
  for (const raw of markdown.split('\n')) {
    if (raw.startsWith('>')) continue;
    const line = raw.trimEnd();
    if (line.startsWith('|')) {
      if (/^\|[\s|:-]+\|$/.test(line)) continue;
      if (!table) {
        flush();
        table = [`<tr>${cells(line).map((c) => `<th>${inline(c)}</th>`).join('')}</tr>`];
      } else {
        table.push(`<tr>${cells(line).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`);
      }
      continue;
    }
    const heading = /^(#{1,3}) (.*)$/.exec(line);
    if (heading) {
      flush();
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (line.startsWith('- ')) {
      if (paragraph.length || table) flush();
      if (!list) out.push('<ul>');
      list = true;
      out.push(`<li>${inline(line.slice(2))}</li>`);
    } else if (line === '') {
      flush();
    } else if (list && raw.startsWith('  ')) {
      out[out.length - 1] = out[out.length - 1].replace('</li>', ` ${inline(line.trim())}</li>`);
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return out.join('\n');
}

export function page(body) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BagaGang — Confidentialité</title>
<style>
body{font-family:-apple-system,system-ui,sans-serif;max-width:760px;margin:0 auto;padding:24px 16px;line-height:1.5;color:#222;background:#fff}
h1{font-size:1.6em}h2{font-size:1.2em;margin-top:1.6em}
table{border-collapse:collapse;width:100%;font-size:.92em}th,td{border:1px solid #ddd;padding:6px;text-align:left;vertical-align:top}
@media (prefers-color-scheme:dark){body{color:#eee;background:#151515}th,td{border-color:#444}}
</style>
</head>
<body>
${body}
</body>
</html>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outDir = process.argv[2] ?? 'dist';
  const markdown = readFileSync(SOURCE, 'utf8');
  // Les notes internes (lignes « > ») ne comptent pas : elles ne sont pas publiées.
  const published = markdown.split('\n').filter((line) => !line.startsWith('>')).join('\n');
  if (published.includes('À COMPLÉTER')) {
    console.warn(`[legal-page] ${SOURCE} contient encore « À COMPLÉTER » : page non publiée.`);
  } else {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, 'confidentialite.html'), page(markdownToHtml(markdown)));
    console.log(`[legal-page] ${join(outDir, 'confidentialite.html')} écrit.`);
  }
}
