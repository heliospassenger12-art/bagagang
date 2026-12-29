import { memo, useDeferredValue, useMemo, useRef } from 'react';
import { FlatList, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { AVATAR_SECTIONS, isWorn, rowsOf, shownChoices, tileLook, writeAvatar, type AvatarLook, type AvatarPage, type AvatarPart, type AvatarSection } from '@/domain/avatar';
import { t } from '@/i18n';
import { a11yState, avatarSectionColors, PressableScale, SegmentedControl, Text, useTheme } from '@/ui';

import { AvatarColors } from './AvatarColors';
import { AvatarTile } from './AvatarTile';
import { choiceName, partName, rowTitle } from './names';

const GAP = 10;
/** Plus de trois vignettes par ligne dès qu'elles gardent une taille confortable au doigt. */
export const columnsFor = (width: number, margin: number) => Math.max(3, Math.floor((width - margin * 2 + GAP) / (76 + GAP)));

type Line = { key: string; part: AvatarPart } & ({ kind: 'title' | 'color' | 'level' } | { kind: 'tiles'; choices: readonly string[] });

/** Une page, ligne par ligne : la liste ne dessine que ce qui est à l'écran. */
function linesOf(look: AvatarLook, page: AvatarPage, columns: number): Line[] {
  const rows = rowsOf(look, page);
  return rows.flatMap(({ part, kind }, index): Line[] => {
    const title: Line[] = rowTitle(rows, index) ? [{ key: `${part}-title`, kind: 'title', part }] : [];
    if (kind !== 'tile') return [...title, { key: part, kind, part }];
    const choices = shownChoices(part);
    const count = Math.ceil(choices.length / columns);
    return [...title, ...Array.from({ length: count }, (_, line): Line => ({ key: `${part}-${line}`, kind: 'tiles', part, choices: choices.slice(line * columns, (line + 1) * columns) }))];
  });
}

export interface AvatarPanelProps {
  section: AvatarSection;
  page: AvatarPage;
  look: AvatarLook;
  mine: string;
  width: number;
  onPage: (page: AvatarPage) => void;
  onChoose: (part: AvatarPart, choice: string) => void;
}

/** Tout ce qui se règle sur une page : des couleurs, son propre avatar avec chaque choix, puis les petits réglages. */
export function AvatarPanel({ section, page, look, mine, width, onPage, onChoose }: AvatarPanelProps) {
  const { spacing } = useTheme();
  const tint = avatarSectionColors[section];
  const columns = columnsFor(width, spacing.lg);
  const size = Math.floor((width - spacing.lg * 2 - GAP * (columns - 1)) / columns);
  const lines = useMemo(() => linesOf(look, page, columns), [columns, look, page]);
  // Les vignettes suivent un instant après la scène : le choix se voit tout de suite, même sur un vieux téléphone.
  const settled = useDeferredValue(look);
  return (
    <View style={styles.flex}>
      <PageTabs pages={AVATAR_SECTIONS[section]} value={page} tint={tint} onChange={onPage} />
      <FlatList
        key={`${page}-${columns}`}
        data={lines}
        keyExtractor={({ key }) => key}
        extraData={[look, settled]}
        initialNumToRender={7}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: GAP }}
        testID={`avatar-page-${page}`}
        renderItem={({ item }) => {
          const { part } = item;
          if (item.kind === 'tiles') {
            return (
              <View style={[styles.tiles, { paddingHorizontal: spacing.lg }]}>
                {item.choices.map((choice) => (
                  <AvatarTile
                    key={choice}
                    part={part}
                    choice={choice}
                    recipe={writeAvatar(tileLook(settled, part, choice))}
                    mine={mine}
                    width={size}
                    selected={isWorn(look, part, choice)}
                    tint={tint}
                    onChoose={onChoose}
                  />
                ))}
              </View>
            );
          }
          if (item.kind === 'color') return <AvatarColors part={part} look={look} onChoose={onChoose} />;
          if (item.kind === 'level') return <Level part={part} value={look[part]} onChoose={onChoose} />;
          return (
            <Text variant="subhead" weight="semibold" accessibilityRole="header" style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xs }}>
              {partName(part)}
            </Text>
          );
        }}
      />
    </View>
  );
}

const Level = memo(function Level({ part, value, onChoose }: { part: AvatarPart; value: string; onChoose: (part: AvatarPart, choice: string) => void }) {
  const { spacing } = useTheme();
  const options = useMemo(() => shownChoices(part).map((choice) => ({ value: choice, label: choiceName(part, choice) })), [part]);
  return (
    <View style={[styles.level, { paddingHorizontal: spacing.lg, gap: spacing.md }]}>
      <Text variant="subhead" weight="semibold" maxFontSizeMultiplier={1.3} style={styles.levelName}>
        {partName(part)}
      </Text>
      <SegmentedControl options={options} value={value} onChange={(choice) => onChoose(part, choice)} accessibilityLabel={partName(part)} style={styles.flex} testID={`avatar-level-${part}`} />
    </View>
  );
});

interface PageTabsProps {
  pages: readonly AvatarPage[];
  value: AvatarPage;
  tint: { fill: string; ink: string };
  onChange: (page: AvatarPage) => void;
}

/** Les pages d'une rubrique (« Yeux », « Cils »…). Une seule page : rien à choisir, rien d'affiché. */
function PageTabs({ pages, value, tint, onChange }: PageTabsProps) {
  const { colors, spacing } = useTheme();
  const list = useRef<ScrollViewInstance>(null);
  const places = useRef(new Map<AvatarPage, number>());
  if (pages.length < 2) return <View style={{ height: spacing.lg }} />;
  // La page choisie revient à l'écran, avec un bout de la précédente.
  const reveal = (page: AvatarPage, animated: boolean) => list.current?.scrollTo({ x: Math.max(0, (places.current.get(page) ?? 0) - 72), animated });
  return (
    <View accessibilityRole="tablist" style={{ paddingTop: spacing.sm }}>
      <ScrollView ref={list} key={pages[0]} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 6 }}>
        {pages.map((page) => {
          const selected = page === value;
          return (
            <PressableScale
              key={page}
              onPress={() => {
                reveal(page, true);
                onChange(page);
              }}
              onLayout={({ nativeEvent }) => {
                places.current.set(page, nativeEvent.layout.x);
                if (page === value) reveal(page, false);
              }}
              haptic="selection"
              accessibilityRole="tab"
              accessibilityLabel={t(`avatar.pages.${page}`)}
              {...a11yState({ selected })}
              testID={`avatar-tab-${page}`}
              style={styles.tabZone}>
              <View style={[styles.tab, { backgroundColor: selected ? tint.fill : colors.surfaceAlt }]}>
                <Text variant="subhead" weight={selected ? 'bold' : 'semibold'} maxFontSizeMultiplier={1.3} style={selected ? { color: tint.ink } : null}>
                  {t(`avatar.pages.${page}`)}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tiles: { flexDirection: 'row', gap: GAP },
  level: { flexDirection: 'row', alignItems: 'center' },
  levelName: { width: 70 },
  tabZone: { minHeight: 46, justifyContent: 'center' },
  tab: { height: 38, borderRadius: 19, paddingHorizontal: 14, justifyContent: 'center' },
});
