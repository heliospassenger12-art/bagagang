/**
 * Le nom d'un logement, écrit sur sa confirmation (« Appartement cosy – Petite France », « Hotel Miradouro da Graça ») : la ligne
 * juste au-dessus de l'adresse. Dans le doute, rien : « Logement » vaut mieux qu'un bout de phrase.
 *
 * Fichier PUR (aucun import React ni Expo), testé dans `bookingName.test.ts`.
 */
import { datesInLine, timeInLine } from './bookingDates';
import type { ISODate } from './types';

const LODGING_WORD =
  /(?<!\p{L})(h[ôo]tels?|hostels?|appart(?:ement|ment|h[ôo]tel)?s?|apartments?|studio|loft|maison(?:nette)?|house|guest\s?house|villa|g[îi]te|chalet|auberge|r[ée]sidence|camping|riad|cabane|cottage|yourte|tipi|mobil-?home|domaine|ch[âa]teau|manoir|mas|ferme|logis|chambres? d[’']h[ôo]tes?|b\s?&\s?b)(?!\p{L})/iu;
/** Mots d'un mail, jamais d'une enseigne. */
const MAIL_WORD =
  /(?<!\p{L})(r[ée]serv\p{L}*|confirm\p{L}*|merci|thank\p{L}*|bonjour|hello|votre|vos|your|you|vous|nuits?|nights?|voyageurs?|guests?|adultes?|adults?|d[ée]tails?|informations?|coordonn[ée]es|contact\p{L}*|h[ôo]te|host|localisation|itin[ée]raire|directions?|plan|map|adresse|address|lieu|location|emplacement|arriv\p{L}*|d[ée]part\w*|check\p{L}*|prix|price|total|annul\p{L}*|cancel\p{L}*|t[ée]l[ée]phone|phone|page|email|e-mail)(?!\p{L})/iu;
const LABEL_ALONE = /^\s*(?:[\p{L}’' ]{0,20}\s)?(?:adresse|address|lieu|location|emplacement)(?:\s[^:：\d]{0,30})?\s*[:：]?\s*$/iu;
const LABELLED = /^(?:nom (?:de l[’'](?:h[ôo]tel|[ée]tablissement)|du logement)|property name|(?:h[ôo]tel|h[ée]bergement|[ée]tablissement|logement|property|accommodation))\s*[:：]\s*(.+)$/iu;
const MAX_NAME = 60;

/** « Les Terrasses du Lac » : au moins deux majuscules, et aucun mot long sans la sienne. */
const isProperName = (text: string): boolean => {
  const words = text.split(/[\s–-]+/).filter((word) => /\p{L}{3}/u.test(word));
  const capital = (word: string) => /^\P{L}*\p{Lu}/u.test(word);
  return words.filter(capital).length >= 2 && words.every((word) => capital(word) || !/\p{L}{4}/u.test(word));
};

function nameIn(line: string, today: ISODate): string {
  const text = line.replace(/^[\s\-–•·]+|[\s\-–•·,]+$/g, '').trim();
  if (text.length < 4 || text.length > MAX_NAME || !/^\P{L}*\p{Lu}/u.test(text)) return '';
  if (/[:@€$£?!]|https?|\d{4,}/i.test(text) || MAIL_WORD.test(text)) return '';
  if (datesInLine(text, today).length > 0 || timeInLine(text) !== null) return '';
  return LODGING_WORD.test(text) || isProperName(text) ? text : '';
}

/** Nom du logement, ou vide. `address` : l'adresse déjà lue dans ces lignes. */
export function lodgingName(lines: readonly string[], address: string, today: ISODate): string {
  for (const line of lines) {
    const labelled = LABELLED.exec(line)?.[1]?.trim() ?? '';
    // « Hébergement : 3 nuits » n'est pas un nom.
    if (labelled && nameIn(labelled, today)) return nameIn(labelled, today);
  }
  const street = address.split(',')[0].trim();
  const at = street.length >= 4 ? lines.findIndex((line) => line.includes(street)) : -1;
  if (at < 1) return '';
  const above = LABEL_ALONE.test(lines[at - 1]) ? at - 2 : at - 1;
  return above >= 0 ? nameIn(lines[above], today) : '';
}
