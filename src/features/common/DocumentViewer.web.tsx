import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native';

import { clampZoom, scrollAfterZoom, TAP_ZOOM } from '@/domain/pageZoom';
import { t } from '@/i18n';
import { drawPdf, dropPages, type PdfDrawing, type PdfPage } from '@/services/pdfPages';
import { Button, darkColors, IconButton, Text, useBackCloses, useSafeInsets, useTheme } from '@/ui';

import type { DocumentViewerProps } from './DocumentViewer';

export type { DocumentViewerProps } from './DocumentViewer';

/**
 * Site : un billet (PDF ou image) en grand, dans l'app elle-même, comme la photo d'un message. Un toucher ou deux doigts
 * l'agrandissent. Fond sombre, pages blanches : un contrôleur scanne le code tel quel.
 */
export function DocumentViewer({ file, title, onClose, onShare }: DocumentViewerProps) {
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  useBackCloses(file !== null, onClose);
  return (
    <Modal visible={file !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.root, { backgroundColor: darkColors.background }]} testID="document-viewer">
        <View style={[styles.bar, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: spacing.md }]}>
          <IconButton icon="close" tone="inverse" filled onPress={onClose} accessibilityLabel={t('common.close')} testID="document-viewer-close" />
          <Text variant="subhead" weight="semibold" tone="inverse" numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          <IconButton icon="share-outline" tone="inverse" filled onPress={onShare} accessibilityLabel={t('common.document.share')} testID="document-viewer-share" />
        </View>
        {file ? <Pages key={file.uri} file={file} title={title} bottom={insets.bottom} onShare={onShare} /> : null}
      </View>
    </Modal>
  );
}

function Pages({ file, title, bottom, onShare }: { file: NonNullable<DocumentViewerProps['file']>; title: string; bottom: number; onShare: () => void }) {
  const { spacing } = useTheme();
  const image = file.kind === 'image';
  const [pages, setPages] = useState<PdfPage[]>([]);
  const [state, setState] = useState<PdfDrawing | 'drawing'>(image ? 'done' : 'drawing');
  const { uri } = file;
  useEffect(() => {
    if (image) return undefined;
    let gone = false;
    const drawn: PdfPage[] = [];
    void drawPdf(uri, {
      stopped: () => gone,
      onPage: (page) => {
        drawn.push(page);
        setPages([...drawn]);
      },
    }).then((end) => {
      if (!gone) setState(end);
    });
    return () => {
      gone = true;
      dropPages(drawn);
    };
  }, [image, uri]);

  if (!image && pages.length === 0) {
    return (
      <View style={[styles.center, { padding: spacing.xl, gap: spacing.lg }]} testID={`document-viewer-${state}`}>
        {state === 'drawing' ? (
          <ActivityIndicator color={darkColors.text} accessibilityLabel={t('common.document.opening')} />
        ) : (
          <>
            <Text variant="callout" tone="inverse" align="center">
              {t(state === 'locked' ? 'common.document.locked' : 'common.document.failed')}
            </Text>
            <Button title={t('common.document.share')} icon="share-outline" onPress={onShare} testID="document-viewer-elsewhere" />
          </>
        )}
      </View>
    );
  }
  return (
    <ZoomPane bottom={bottom}>
      {image ? (
        <img src={uri} alt={title} draggable={false} style={PAGE} data-testid="document-page-1" />
      ) : (
        pages.map((page, index) => (
          <img
            key={page.uri}
            src={page.uri}
            alt={t('common.document.page', { title, number: index + 1 })}
            draggable={false}
            style={{ ...PAGE, aspectRatio: `${page.width} / ${page.height}` }}
            data-testid={`document-page-${index + 1}`}
          />
        ))
      )}
    </ZoomPane>
  );
}

const between = (touches: TouchList) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

/** Les pages, qui défilent dans les deux sens une fois agrandies. Le navigateur, lui, agrandirait toute l'app avec. */
function ZoomPane({ bottom, children }: { bottom: number; children: React.ReactNode }) {
  const pane = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const zoom = useRef(1);
  const [large, setLarge] = useState(false);

  const apply = useCallback((wanted: number, x: number, y: number) => {
    if (!pane.current || !sheet.current) return;
    const next = clampZoom(wanted);
    const box = pane.current.getBoundingClientRect();
    const left = scrollAfterZoom(pane.current.scrollLeft, x - box.left, zoom.current, next);
    const top = scrollAfterZoom(pane.current.scrollTop, y - box.top, zoom.current, next);
    zoom.current = next;
    sheet.current.style.width = `${next * 100}%`;
    pane.current.scrollLeft = left;
    pane.current.scrollTop = top;
    setLarge(next > 1.05);
  }, []);

  useEffect(() => {
    const node = pane.current;
    if (!node) return undefined;
    let start: { spread: number; zoom: number } | null = null;
    const down = (event: TouchEvent) => {
      if (event.touches.length === 2) start = { spread: between(event.touches), zoom: zoom.current };
    };
    const move = (event: TouchEvent) => {
      if (!start || event.touches.length !== 2) return;
      event.preventDefault();
      const [a, b] = [event.touches[0], event.touches[1]];
      apply((start.zoom * between(event.touches)) / Math.max(1, start.spread), (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
    };
    const up = (event: TouchEvent) => {
      if (event.touches.length < 2) start = null;
    };
    node.addEventListener('touchstart', down, { passive: true });
    node.addEventListener('touchmove', move, { passive: false });
    node.addEventListener('touchend', up);
    node.addEventListener('touchcancel', up);
    return () => {
      node.removeEventListener('touchstart', down);
      node.removeEventListener('touchmove', move);
      node.removeEventListener('touchend', up);
      node.removeEventListener('touchcancel', up);
    };
  }, [apply]);

  const toggle = (x: number, y: number) => apply(zoom.current > 1.05 ? 1 : TAP_ZOOM, x, y);
  const middle = () => {
    const box = pane.current?.getBoundingClientRect();
    if (box) toggle(box.left + box.width / 2, box.top + box.height / 2);
  };

  return (
    <View style={styles.stage}>
      <div ref={pane} style={PANE} onClick={(event: MouseEvent) => toggle(event.clientX, event.clientY)} data-testid="document-pane">
        <div ref={sheet} style={{ ...SHEET, paddingBottom: bottom + 72 }}>
          {children}
        </div>
      </div>
      <View style={[styles.zoom, { bottom: bottom + 16 }]}>
        <IconButton
          icon={large ? 'contract-outline' : 'expand-outline'}
          tone="inverse"
          filled
          onPress={middle}
          accessibilityLabel={t(large ? 'common.document.smaller' : 'common.document.larger')}
          testID="document-zoom"
        />
      </View>
    </View>
  );
}

const PANE: CSSProperties = { position: 'absolute', inset: 0, overflow: 'auto', overscrollBehavior: 'contain', touchAction: 'pan-x pan-y', WebkitOverflowScrolling: 'touch' };
const SHEET: CSSProperties = { width: '100%', minHeight: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 10 };
const PAGE: CSSProperties = { display: 'block', width: '100%', height: 'auto', background: '#ffffff', userSelect: 'none', WebkitUserSelect: 'none' };

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, minHeight: 0 },
  zoom: { position: 'absolute', right: 16 },
});
