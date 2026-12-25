import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { searchThemes } from '@/domain/themeSearch';
import { themeLayout, type EventTaste, type ThemeGroupKey, type Nearby, type ThemeSection, type TripStyle } from '@/domain/themeGroups';
import type { InterestTheme } from '@/domain/types';
import { t, tn } from '@/i18n';
import { a11yState, Badge, Card, Icon, PressableScale, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

import { EVENT_TASTE_ICONS, eventTasteLabel, THEME_ICONS, themeLabel } from './discoverDisplay';
import { ThemeTile } from './ThemeTile';

const GROUP_LOOK: Record<ThemeGroupKey, { icon: IconName; tone: Tone }> = {
  food: { icon: 'restaurant', tone: 'accent' },
  culture: { icon: 'color-palette', tone: 'primary' },
  outdoors: { icon: 'leaf', tone: 'success' },
  thrill: { icon: 'flash', tone: 'warning' },
  fun: { icon: 'happy', tone: 'accent' },
  relax: { icon: 'flower', tone: 'primary' },
  events: { icon: 'ticket', tone: 'warning' },
};

interface Option {
  key: string;
  label: string;
  icon: IconName;
  selected: boolean;
  onToggle: () => void;
  testID: string;
}

interface Group {
  key: ThemeGroupKey;
  options: Option[];
}

const chosenIn = (group: Group) => group.options.filter((option) => option.selected);

export interface ThemePickerProps {
  themes: readonly InterestTheme[];
  onToggle: (theme: InterestTheme) => void;
  /** « Événements » (match, concert…) : propres à un voyage, gardés sur le téléphone. Absent : catégorie masquée. */
  events?: { chosen: readonly EventTaste[]; onToggle: (taste: EventTaste) => void };
  /** Genre du voyage : ce qui lui va est déplié, le reste rangé sous « Autres envies » (absent en pleine nature). */
  style?: TripStyle;
  /** Ce qu'il y a vraiment autour du séjour (`null` : pas encore su). */
  nearby?: Nearby | null;
  /** Mot tapé dans la loupe : les thèmes trouvés remplacent les catégories. */
  query?: string;
  testID?: string;
}

/**
 * Thèmes rangés par catégories à déplier. Fermée, une catégorie dit ce qu'on y a choisi (ou ce qu'on y trouve).
 * Ce qui va avec le voyage est ouvert ; si l'on a déjà choisi, tout est fermé : on relit d'un coup d'œil.
 */
export function ThemePicker({ themes, onToggle, events, style = 'any', nearby = null, query = '', testID = 'theme-picker' }: ThemePickerProps) {
  const { spacing } = useTheme();
  const toGroup = (section: ThemeSection): Group => ({
    key: section.key,
    options: [
      ...section.themes.map((theme) => ({
        key: theme,
        label: themeLabel(theme),
        icon: THEME_ICONS[theme],
        selected: themes.includes(theme),
        onToggle: () => onToggle(theme),
        testID: `theme-tile-${theme}`,
      })),
      ...(events ? section.events : []).map((taste) => ({
        key: taste,
        label: eventTasteLabel(taste),
        icon: EVENT_TASTE_ICONS[taste],
        selected: !!events?.chosen.includes(taste),
        onToggle: () => events?.onToggle(taste),
        testID: `event-taste-${taste}`,
      })),
    ],
  });
  const layout = themeLayout(style, { nearby, chosen: [...themes, ...(events?.chosen ?? [])] });
  const featured = layout.featured.map(toGroup).filter((group) => group.options.length > 0);
  const others = layout.others.map(toGroup).filter((group) => group.options.length > 0);

  const [open, setOpen] = useState<readonly string[]>(() => {
    if (themes.length + (events?.chosen.length ?? 0) > 0) return [];
    return featured.length > 0 ? featured.map((group) => `featured-${group.key}`) : ['others-food'];
  });
  const toggle = (id: string) => setOpen((list) => (list.includes(id) ? list.filter((one) => one !== id) : [...list, id]));
  const card = (group: Group, part: 'featured' | 'others') => (
    <GroupCard key={`${part}-${group.key}`} group={group} part={part} open={open.includes(`${part}-${group.key}`)} onToggleOpen={() => toggle(`${part}-${group.key}`)} />
  );

  if (query.trim().length >= 2) {
    const all = [...featured, ...others].flatMap((group) => group.options).map((option) => ({ ...option, words: t(`discover.themeSearch.words.${option.key}` as 'discover.themeSearch.words.museums') }));
    const found = searchThemes(all, query);
    return (
      <View testID="theme-search-results">
        {found.length === 0 ? (
          <Text tone="secondary" accessibilityLiveRegion="polite" testID="theme-search-none">
            {t('discover.themeSearch.none', { query: query.trim() })}
          </Text>
        ) : (
          <View style={[styles.options, { gap: spacing.sm }]}>
            {found.map((option) => (
              <ThemeTile key={option.key} label={option.label} icon={option.icon} selected={option.selected} onToggle={option.onToggle} testID={option.testID} />
            ))}
          </View>
        )}
      </View>
    );
  }

  // Genre inconnu, ou goûts de la fiche : toutes les catégories, à égalité.
  if (featured.length === 0) {
    return (
      <View style={{ gap: spacing.sm }} testID={testID}>
        {others.map((group) => card(group, 'others'))}
      </View>
    );
  }

  const othersOpen = open.includes('others');
  const othersChosen = others.flatMap(chosenIn);
  const othersSummary = othersChosen.length > 0 ? othersChosen.map((option) => option.label).join(', ') : others.map((group) => t(`discover.themeGroups.${group.key}`)).join(', ');
  return (
    <View style={{ gap: spacing.sm }} testID={testID}>
      {featured.map((group) => card(group, 'featured'))}
      {others.length === 0 ? null : (
      <PressableScale
        onPress={() => toggle('others')}
        scaleTo={0.99}
        accessibilityRole="button"
        accessibilityLabel={`${t('discover.themeGroups.others')}. ${othersSummary}`}
        {...a11yState({ expanded: othersOpen })}
        style={[styles.header, { gap: spacing.sm, paddingHorizontal: spacing.lg }]}
        testID="theme-others">
        <View style={styles.text}>
          <Text variant="callout" weight="semibold" tone="secondary">
            {t('discover.themeGroups.others')}
          </Text>
          {othersOpen ? null : (
            <Text variant="footnote" tone={othersChosen.length > 0 ? 'primary' : 'tertiary'} numberOfLines={1}>
              {othersSummary}
            </Text>
          )}
        </View>
        {othersChosen.length > 0 ? <Badge text={String(othersChosen.length)} tone="primary" style={styles.badge} /> : null}
        <Icon name={othersOpen ? 'chevron-up' : 'chevron-down'} size={20} tone="tertiary" />
      </PressableScale>
      )}
      {othersOpen ? others.map((group) => card(group, 'others')) : null}
    </View>
  );
}

function GroupCard({ group, part, open, onToggleOpen }: { group: Group; part: 'featured' | 'others'; open: boolean; onToggleOpen: () => void }) {
  const theme = useTheme();
  const { radius, spacing } = theme;
  const look = GROUP_LOOK[group.key];
  const palette = tonePalette(theme, look.tone);
  const title = t(`discover.themeGroups.${group.key}`);
  const chosen = chosenIn(group);
  const summary = (chosen.length > 0 ? chosen : group.options).map((option) => option.label).join(', ');
  return (
    <Card padding="none">
      <PressableScale
        onPress={onToggleOpen}
        scaleTo={0.99}
        accessibilityRole="button"
        accessibilityLabel={[title, chosen.length > 0 ? tn('discover.interests.selectedCount', chosen.length) : null, open ? null : summary].filter(Boolean).join('. ')}
        {...a11yState({ expanded: open })}
        style={[styles.header, { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}
        // Une catégorie peut être en deux morceaux (« Sport » : devant pour un bivouac, le reste dans « Autres envies »).
        testID={part === 'featured' ? `theme-group-${group.key}` : `theme-other-${group.key}`}>
        <View style={[styles.icon, { backgroundColor: palette.soft, borderRadius: radius.pill }]}>
          <Icon name={look.icon} size={20} color={palette.fg} />
        </View>
        <View style={styles.text}>
          <Text variant="headline">{title}</Text>
          {open ? null : (
            <Text variant="footnote" tone={chosen.length > 0 ? 'primary' : 'secondary'} numberOfLines={1}>
              {summary}
            </Text>
          )}
        </View>
        {chosen.length > 0 ? <Badge text={String(chosen.length)} tone="primary" style={styles.badge} /> : null}
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} tone="tertiary" />
      </PressableScale>
      {open ? (
        <View style={[styles.options, { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }]}>
          {group.options.map((option) => (
            <ThemeTile key={option.key} label={option.label} icon={option.icon} selected={option.selected} onToggle={option.onToggle} testID={option.testID} />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  badge: { alignSelf: 'center' },
  options: { flexDirection: 'row', flexWrap: 'wrap' },
});
