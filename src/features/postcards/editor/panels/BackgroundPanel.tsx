import { useState } from 'react';
import { View } from 'react-native';

import { setBackground } from '@/domain/postcardEdit';
import { PATTERN_DEFAULTS, POSTCARD_GRADIENTS } from '@/domain/postcardPalette';
import { POSTCARD_PAPER_IDS, POSTCARD_PATTERN_IDS, type PostcardBackground } from '@/domain/postcards';
import { t, type TKey } from '@/i18n';
import { SegmentedControl, useTheme } from '@/ui';

import { CardBackground } from '../../render/CardBackground';
import { ColorRow } from '../ColorRow';
import { OptionTile } from '../OptionTile';
import type { PanelProps } from '../panelTypes';
import { TileRow } from '../TileRow';

type BackgroundTab = PostcardBackground['kind'];

/** Petit aperçu d'un fond, dessiné par le même composant que la carte. */
function Swatch({ background }: { background: PostcardBackground }) {
  const { colors, radius } = useTheme();
  return (
    <View style={{ width: 68, height: 48, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
      <CardBackground background={background} orientation="landscape" />
    </View>
  );
}

/** Fond du recto : couleur unie, dégradé, papier ou motif (dont on choisit les deux couleurs). */
export function BackgroundPanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const { committed, apply } = editor;
  const background = committed.front.background;
  const [tab, setTab] = useState<BackgroundTab>(background.kind);
  const set = (next: PostcardBackground) => apply((design) => setBackground(design, next));

  return (
    <View style={{ gap: spacing.sm }}>
      <SegmentedControl<BackgroundTab>
        options={[
          { value: 'color', label: t('postcards.editor.background.tabs.color') },
          { value: 'gradient', label: t('postcards.editor.background.tabs.gradient') },
          { value: 'paper', label: t('postcards.editor.background.tabs.paper') },
          { value: 'pattern', label: t('postcards.editor.background.tabs.pattern') },
        ]}
        value={tab}
        onChange={setTab}
        testID="postcard-background-tabs"
      />

      {tab === 'color' ? (
        <ColorRow
          label={t('postcards.editor.background.color')}
          value={background.kind === 'color' ? background.color : ''}
          onChange={(color) => set({ kind: 'color', color })}
          testID="postcard-background-color"
        />
      ) : null}

      {tab === 'gradient' ? (
        <TileRow testID="postcard-gradients">
          {POSTCARD_GRADIENTS.map((preset) => {
            // Les noms des dégradés suivent la liste `POSTCARD_GRADIENTS` (clé construite à partir de l'identifiant).
            const name = t(`postcards.gradients.${preset.id}` as TKey);
            const value: PostcardBackground = { kind: 'gradient', from: preset.from, to: preset.to, angle: preset.angle };
            const selected =
              background.kind === 'gradient' && background.from === preset.from && background.to === preset.to && background.angle === preset.angle;
            return (
              <OptionTile
                key={preset.id}
                label={name}
                selected={selected}
                onPress={() => set(value)}
                accessibilityLabel={t('postcards.editor.background.gradient', { name })}
                testID={`postcard-gradient-${preset.id}`}>
                <Swatch background={value} />
              </OptionTile>
            );
          })}
        </TileRow>
      ) : null}

      {tab === 'paper' ? (
        <TileRow testID="postcard-papers">
          {POSTCARD_PAPER_IDS.map((paper) => (
            <OptionTile
              key={paper}
              label={t(`postcards.papers.${paper}`)}
              selected={background.kind === 'paper' && background.paper === paper}
              onPress={() => set({ kind: 'paper', paper })}
              testID={`postcard-paper-${paper}`}>
              <Swatch background={{ kind: 'paper', paper }} />
            </OptionTile>
          ))}
        </TileRow>
      ) : null}

      {tab === 'pattern' ? (
        <>
          <TileRow testID="postcard-patterns">
            {POSTCARD_PATTERN_IDS.map((pattern) => {
              const selected = background.kind === 'pattern' && background.pattern === pattern;
              // Le motif choisi garde ses couleurs ; les autres se montrent dans leurs couleurs conseillées.
              const value: PostcardBackground = selected ? background : { kind: 'pattern', pattern, ...PATTERN_DEFAULTS[pattern] };
              return (
                <OptionTile
                  key={pattern}
                  label={t(`postcards.patterns.${pattern}`)}
                  selected={selected}
                  onPress={() => set(value)}
                  testID={`postcard-pattern-${pattern}`}>
                  <Swatch background={value} />
                </OptionTile>
              );
            })}
          </TileRow>
          {background.kind === 'pattern' ? (
            <>
              <ColorRow
                label={t('postcards.editor.background.patternColor')}
                value={background.color}
                onChange={(color) => set({ ...background, color })}
                testID="postcard-pattern-color"
              />
              <ColorRow
                label={t('postcards.editor.background.groundColor')}
                value={background.ground}
                onChange={(ground) => set({ ...background, ground })}
                testID="postcard-pattern-ground"
              />
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
