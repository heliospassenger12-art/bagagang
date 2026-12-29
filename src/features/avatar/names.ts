/** Le nom de chaque réglage et de chaque choix : écrit à côté des petits réglages, lu par VoiceOver sur les vignettes. */
import { AVATAR_PAGES, type AvatarPage, type AvatarPart, type AvatarRowKind } from '@/domain/avatar';
import { t, type TKey } from '@/i18n';

const COLORS: ReadonlySet<AvatarPart> = new Set(
  (Object.keys(AVATAR_PAGES) as AvatarPage[]).flatMap((page) => AVATAR_PAGES[page].filter(({ kind }) => kind === 'color').map(({ part }) => part)),
);

export const partName = (part: AvatarPart): string => t(`avatar.parts.${part}`);

export function choiceName(part: AvatarPart, choice: string): string {
  if (part === 'skin') return t('avatar.skinTone', { number: Number(choice.slice(1)) });
  return t((COLORS.has(part) ? `avatar.tints.${choice}` : `avatar.choices.${part}.${choice}`) as TKey);
}

/** Ce que lit VoiceOver : « Coiffure : Queue de cheval ». */
export const choiceLabel = (part: AvatarPart, choice: string): string => t('avatar.choice', { part: partName(part), choice: choiceName(part, choice) });

/**
 * Le nom écrit au-dessus d'une rangée. Les images parlent d'elles-mêmes : un nom seulement quand deux rangées du même genre se
 * suivent sur la page. (Les petits réglages, eux, ont toujours le leur, à côté.)
 */
export const rowTitle = (rows: readonly { part: AvatarPart; kind: AvatarRowKind }[], index: number): string | null => {
  const row = rows[index];
  if (!row || row.kind === 'level' || rows.filter(({ kind }) => kind === row.kind).length < 2) return null;
  return partName(row.part);
};
