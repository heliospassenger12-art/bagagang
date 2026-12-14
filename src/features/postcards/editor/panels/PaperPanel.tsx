import { useMemo } from 'react';
import { View } from 'react-native';

import { setBackPaper } from '@/domain/postcardEdit';
import { POSTCARD_BACK_PAPER_IDS, cardSize } from '@/domain/postcards';
import { t } from '@/i18n';
import { Text, useTheme } from '@/ui';

import { PostcardBack } from '../../render/PostcardBack';
import { OptionTile } from '../OptionTile';
import type { PanelProps } from '../panelTypes';
import { TileRow } from '../TileRow';

const THUMB_HEIGHT = 70;

/** Papier du verso. Chaque vignette est VOTRE verso, redessiné sur le papier proposé. */
export function PaperPanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const { committed, apply } = editor;
  const previews = useMemo(() => POSTCARD_BACK_PAPER_IDS.map((id) => ({ id, design: setBackPaper(committed, id) })), [committed]);
  const shape = cardSize(committed.orientation, 100);
  const width = (THUMB_HEIGHT * shape.width) / shape.height;

  return (
    <View style={{ gap: spacing.sm }}>
      <TileRow testID="postcard-back-papers">
        {previews.map(({ id, design }) => {
          const name = t(`postcards.backPapers.${id}`);
          return (
            <OptionTile
              key={id}
              label={name}
              selected={committed.back.paper === id}
              onPress={() => apply((current) => setBackPaper(current, id))}
              accessibilityLabel={t('postcards.editor.paper.choose', { name })}
              labelWidth={width + 8}
              testID={`postcard-back-paper-${id}`}>
              <PostcardBack design={design} width={width} fast />
            </OptionTile>
          );
        })}
      </TileRow>
      <Text variant="caption" tone="secondary">
        {t('postcards.editor.paper.inkNote')}
      </Text>
    </View>
  );
}
