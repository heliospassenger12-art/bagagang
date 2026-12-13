import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { session, useSession, type ThemePreference } from '@/data/session';
import type { ShareSettings } from '@/domain/permissions';
import type { User } from '@/domain/types';
import { t } from '@/i18n';

import { ActionSheet, type ActionSheetAction } from '../ActionSheet';
import { Avatar } from '../Avatar';
import { AvatarStack } from '../AvatarStack';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Card } from '../Card';
import { CheckCircle } from '../CheckCircle';
import { Chip } from '../Chip';
import { confirm } from '../confirm';
import { COVERS } from '../covers';
import { DateField } from '../DateField';
import { Divider } from '../Divider';
import { EmptyState } from '../EmptyState';
import { Fab } from '../Fab';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { ListRow } from '../ListRow';
import { ProgressBar } from '../ProgressBar';
import { Screen } from '../Screen';
import { ScreenHeader } from '../ScreenHeader';
import { SectionHeader } from '../SectionHeader';
import { SegmentedControl, type SegmentedOption } from '../SegmentedControl';
import { SelectRow } from '../SelectRow';
import { Sheet } from '../Sheet';
import { SoonBadge } from '../SoonBadge';
import { SwitchRow } from '../SwitchRow';
import { Text } from '../Text';
import { TextField } from '../TextField';
import { lightColors, typography, type ThemeColors, type TypographyVariant } from '../theme';
import { useTheme } from '../ThemeProvider';
import { useToast } from '../Toast';
import { VisibilityBadge } from '../VisibilityBadge';
import { VisibilityControl } from '../VisibilityControl';

// Faux participants, uniquement pour cette galerie (les prénoms sont des données, pas des textes d'interface).
// Leur couleur d'avatar est prise dans le thème pour ne pas écrire de couleur en dur ici.
const DEMO_DATE = '2027-01-01T00:00:00.000Z';
const demoUser = (id: string, name: string, color: string): User => ({
  id,
  name,
  color,
  isSimulated: true,
  createdAt: DEMO_DATE,
  updatedAt: DEMO_DATE,
});
const ME = demoUser('demo-me', 'Alex Martin', lightColors.primary);
const CAMILLE = demoUser('demo-camille', 'Camille Roux', lightColors.accent);
const MEMBERS: User[] = [
  ME,
  CAMILLE,
  demoUser('demo-ines', 'Inès Benali', lightColors.private),
  demoUser('demo-tom', 'Tom Leroy', lightColors.warning),
  demoUser('demo-jade', 'Jade Petit', lightColors.success),
  demoUser('demo-noe', 'Noé Garcia', lightColors.danger),
];

const TEXT_VARIANTS = Object.keys(typography) as TypographyVariant[];
const COLOR_NAMES: (keyof ThemeColors)[] = [
  'primary',
  'primarySoft',
  'accent',
  'accentSoft',
  'success',
  'warning',
  'danger',
  'private',
  'shared',
  'custom',
  'surface',
  'surfaceAlt',
];

type ListKind = 'packing' | 'todo';
type SplitChoice = 'equal' | 'shares';
type CategoryChip = 'all' | 'transport' | 'food' | 'lodging';

/**
 * Galerie de tous les composants du design system, avec un sélecteur de
 * thème. Sert à vérifier d'un coup d'œil l'apparence en clair et en sombre.
 * Route : `/dev/ui`. Suppose `AppThemeProvider` et `ToastProvider` au-dessus
 * (voir src/app/dev/ui.tsx).
 */
export function UiGallery() {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const toast = useToast();
  const themePreference = useSession((state) => state.themePreference);

  const [tripName, setTripName] = useState('');
  const [amount, setAmount] = useState('0');
  const [note, setNote] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<Date | null>(null);
  const [dateTime, setDateTime] = useState<Date | null>(() => new Date(2027, 4, 12, 8, 30));
  const [listKind, setListKind] = useState<ListKind>('packing');
  const [category, setCategory] = useState<CategoryChip>('all');
  const [reminders, setReminders] = useState(true);
  const [hideDone, setHideDone] = useState(false);
  const [split, setSplit] = useState<SplitChoice>('equal');
  const [checked, setChecked] = useState<Record<string, boolean>>({ passport: true, charger: false, sunscreen: false });
  const [share, setShare] = useState<ShareSettings>({ visibility: 'private', sharedWith: [] });
  const [done, setDone] = useState(12);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const total = 20;

  const themeOptions: SegmentedOption<ThemePreference>[] = [
    { value: 'system', label: t('common.devGallery.themeSystem'), icon: 'phone-portrait-outline' },
    { value: 'light', label: t('common.devGallery.themeLight'), icon: 'sunny-outline' },
    { value: 'dark', label: t('common.devGallery.themeDark'), icon: 'moon-outline' },
  ];
  const listOptions: SegmentedOption<ListKind>[] = [
    { value: 'packing', label: t('common.devGallery.segPacking'), icon: 'briefcase-outline' },
    { value: 'todo', label: t('common.devGallery.segTodo'), icon: 'checkbox-outline' },
  ];
  const chips: { value: CategoryChip; label: string }[] = [
    { value: 'all', label: t('common.devGallery.chipAll') },
    { value: 'transport', label: t('common.devGallery.chipTransport') },
    { value: 'food', label: t('common.devGallery.chipFood') },
    { value: 'lodging', label: t('common.devGallery.chipLodging') },
  ];
  const checks: { key: string; label: string }[] = [
    { key: 'passport', label: t('common.devGallery.checkPassport') },
    { key: 'charger', label: t('common.devGallery.checkCharger') },
    { key: 'sunscreen', label: t('common.devGallery.checkSunscreen') },
  ];

  const askConfirm = async () => {
    const ok = await confirm({
      title: t('common.confirmDeleteTitle'),
      message: t('common.confirmDeleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    toast.show(ok ? t('common.devGallery.confirmYes') : t('common.devGallery.confirmNo'), {
      tone: ok ? 'success' : 'default',
    });
  };

  const chosen = (label: string) => toast.show(t('common.devGallery.actionChosen', { label }));
  const actions: ActionSheetAction[] = [
    {
      key: 'share',
      label: t('common.devGallery.actionShare'),
      icon: 'chatbubble-ellipses-outline',
      onPress: () => chosen(t('common.devGallery.actionShare')),
    },
    {
      key: 'save',
      label: t('common.devGallery.actionSave'),
      icon: 'download-outline',
      onPress: () => chosen(t('common.devGallery.actionSave')),
    },
    {
      key: 'story',
      label: t('common.devGallery.actionStory'),
      icon: 'logo-instagram',
      soon: true,
      onPress: () => undefined,
    },
    {
      key: 'delete',
      label: t('common.delete'),
      icon: 'trash-outline',
      destructive: true,
      onPress: () => void askConfirm(),
    },
  ];

  const fakeSave = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1500);
  };

  const row = [styles.row, { gap: spacing.sm }];
  const column = { gap: spacing.md };

  return (
    <Screen
      scroll
      contentContainerStyle={{ paddingBottom: spacing.xxl * 3 }}
      header={
        <ScreenHeader
          title={t('common.appName')}
          subtitle={t('common.devGallery.title')}
          back
          right={
            <IconButton
              icon="search"
              accessibilityLabel={t('common.search')}
              onPress={() => toast.show(t('common.search'))}
            />
          }
        />
      }
      floating={
        <Fab
          icon="add"
          label={t('common.devGallery.fabLabel')}
          accessibilityLabel={t('common.devGallery.fabLabel')}
          onPress={() => toast.show(t('common.devGallery.fabToast'))}
          testID="gallery-fab"
        />
      }
      testID="ui-gallery">
      <ScreenHeader large title={t('common.devGallery.title')} subtitle={t('common.devGallery.subtitle')} />

      <SectionHeader title={t('common.devGallery.theme')} />
      <SegmentedControl
        options={themeOptions}
        value={themePreference}
        onChange={(value) => session.set({ themePreference: value })}
        accessibilityLabel={t('common.devGallery.theme')}
        testID="theme-switch"
      />

      <SectionHeader title={t('common.devGallery.sectionText')} />
      <Card>
        <View style={{ gap: spacing.sm }}>
          {TEXT_VARIANTS.map((variant) => (
            <Text key={variant} variant={variant} numberOfLines={1}>
              {variant} · {t('common.devGallery.sampleSentence')}
            </Text>
          ))}
          <Divider spacing="sm" />
          <View style={row}>
            <Text tone="secondary">secondary</Text>
            <Text tone="tertiary">tertiary</Text>
            <Text tone="primary">primary</Text>
            <Text tone="accent">accent</Text>
            <Text tone="success">success</Text>
            <Text tone="warning">warning</Text>
            <Text tone="danger">danger</Text>
          </View>
          <Text strike tone="secondary">
            {t('common.devGallery.sampleStrike')}
          </Text>
        </View>
      </Card>

      <SectionHeader title={t('common.devGallery.sectionColors')} />
      <View style={row}>
        {COLOR_NAMES.map((name) => (
          <View key={name} style={styles.swatch}>
            <View
              style={[
                styles.swatchColor,
                { backgroundColor: colors[name], borderRadius: radius.md, borderColor: colors.border },
              ]}
            />
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {name}
            </Text>
          </View>
        ))}
      </View>

      <SectionHeader title={t('common.devGallery.sectionButtons')} />
      <View style={column}>
        <Button title={t('common.devGallery.btnPrimary')} icon="add" onPress={fakeSave} fullWidth />
        <View style={row}>
          <Button title={t('common.devGallery.btnSecondary')} variant="secondary" icon="person-add-outline" onPress={fakeSave} />
          <Button title={t('common.devGallery.btnTonal')} variant="tonal" onPress={fakeSave} />
        </View>
        <View style={row}>
          <Button title={t('common.devGallery.btnGhost')} variant="ghost" onPress={fakeSave} />
          <Button title={t('common.devGallery.btnDanger')} variant="danger" icon="trash-outline" onPress={fakeSave} />
        </View>
        <View style={row}>
          <Button title={t('common.devGallery.btnSmall')} size="sm" onPress={fakeSave} />
          <Button title={t('common.devGallery.btnSmall')} size="sm" variant="tonal" onPress={fakeSave} />
          <Button title={t('common.devGallery.btnLoading')} loading={loading} onPress={fakeSave} />
          <Button title={t('common.devGallery.btnDisabled')} disabled onPress={fakeSave} />
        </View>
        <Button title={t('common.devGallery.btnLarge')} size="lg" iconRight="arrow-forward" onPress={fakeSave} fullWidth />
        <View style={row}>
          <IconButton icon="share-outline" accessibilityLabel={t('common.devGallery.iconShare')} onPress={fakeSave} />
          <IconButton icon="heart" tone="accent" filled accessibilityLabel={t('common.devGallery.iconFavorite')} onPress={fakeSave} />
          <IconButton icon="camera" tone="primary" filled size="lg" accessibilityLabel={t('common.devGallery.iconPhoto')} onPress={fakeSave} />
          <IconButton icon="ellipsis-horizontal" filled size="sm" accessibilityLabel={t('common.devGallery.iconMore')} onPress={fakeSave} />
          <IconButton icon="trash-outline" tone="danger" filled accessibilityLabel={t('common.delete')} onPress={fakeSave} />
          <IconButton icon="close" disabled accessibilityLabel={t('common.close')} onPress={fakeSave} />
        </View>
      </View>

      <SectionHeader title={t('common.devGallery.sectionCards')} />
      <View style={column}>
        <Card>
          <View style={[styles.rowBetween, { gap: spacing.md }]}>
            <View style={styles.flex}>
              <Text variant="headline">{t('common.devGallery.cardTitle')}</Text>
              <Text variant="subhead" tone="secondary">
                {t('common.devGallery.cardSubtitle')}
              </Text>
            </View>
            <VisibilityBadge visibility="private" />
          </View>
          <ProgressBar value={done / total} style={{ marginTop: spacing.md }} />
        </Card>
        <Card onPress={() => toast.show(t('common.devGallery.cardPressable'))} accessibilityLabel={t('common.devGallery.cardPressable')}>
          <View style={[styles.rowBetween, { gap: spacing.md }]}>
            <View style={styles.flex}>
              <Text variant="headline">{t('common.devGallery.cardPressable')}</Text>
              <Text variant="subhead" tone="secondary">
                {t('common.devGallery.cardPressableHint')}
              </Text>
            </View>
            <AvatarStack users={MEMBERS} max={3} />
          </View>
        </Card>
        <Card elevated={false} padding="sm">
          <Text variant="subhead" tone="secondary">
            {t('common.devGallery.cardFlat')}
          </Text>
        </Card>
      </View>

      <SectionHeader title={t('common.devGallery.sectionFields')} />
      <View style={column}>
        <TextField
          label={t('common.devGallery.fieldNameLabel')}
          placeholder={t('common.devGallery.fieldNamePlaceholder')}
          helper={t('common.devGallery.fieldNameHelper')}
          value={tripName}
          onChangeText={setTripName}
          left={<Icon name="airplane-outline" size={20} tone="secondary" />}
          testID="field-name"
        />
        <TextField
          label={t('common.devGallery.fieldAmountLabel')}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          error={Number(amount.replace(',', '.')) > 0 ? undefined : t('common.devGallery.fieldAmountError')}
          right={<Text tone="secondary">EUR</Text>}
        />
        <TextField
          label={t('common.devGallery.fieldNoteLabel')}
          placeholder={t('common.devGallery.fieldNotePlaceholder')}
          value={note}
          onChangeText={setNote}
          multiline
        />
        <DateField label={t('common.devGallery.fieldDateLabel')} value={date} onChange={setDate} testID="field-date" />
        <DateField label={t('common.devGallery.fieldTimeLabel')} mode="time" value={time} onChange={setTime} />
        <DateField
          label={t('common.devGallery.fieldDateTimeLabel')}
          mode="datetime"
          value={dateTime}
          onChange={setDateTime}
        />
      </View>

      <SectionHeader title={t('common.devGallery.sectionChoices')} />
      <View style={column}>
        <SegmentedControl
          options={listOptions}
          value={listKind}
          onChange={setListKind}
          accessibilityLabel={t('common.devGallery.segLabel')}
        />
        <View style={row}>
          {chips.map((chip) => (
            <Chip
              key={chip.value}
              label={chip.label}
              selected={category === chip.value}
              onPress={() => setCategory(chip.value)}
            />
          ))}
          <Chip label={t('common.devGallery.chipStatic')} icon="pricetag-outline" tone="accent" selected />
        </View>
        <Card padding="none">
          <SwitchRow
            label={t('common.devGallery.switchReminders')}
            description={t('common.devGallery.switchRemindersHint')}
            icon="notifications-outline"
            value={reminders}
            onValueChange={setReminders}
          />
          <Divider inset={spacing.lg} />
          <SwitchRow label={t('common.devGallery.switchHideDone')} value={hideDone} onValueChange={setHideDone} />
        </Card>
        <Card padding="none">
          <SelectRow
            title={t('common.devGallery.selectEqual')}
            subtitle={t('common.devGallery.selectEqualHint')}
            selected={split === 'equal'}
            onPress={() => setSplit('equal')}
          />
          <Divider inset={spacing.lg} />
          <SelectRow
            title={t('common.devGallery.selectShares')}
            subtitle={t('common.devGallery.selectSharesHint')}
            selected={split === 'shares'}
            onPress={() => setSplit('shares')}
          />
        </Card>
        <Card padding="none">
          {checks.map((item, index) => (
            <View key={item.key}>
              {index > 0 ? <Divider inset={spacing.lg + 28 + spacing.md} /> : null}
              <ListRow
                title={item.label}
                left={
                  <CheckCircle
                    checked={!!checked[item.key]}
                    onToggle={(next) => setChecked((current) => ({ ...current, [item.key]: next }))}
                    accessibilityLabel={item.label}
                    testID={`check-${item.key}`}
                  />
                }
              />
            </View>
          ))}
        </Card>
      </View>

      <SectionHeader
        title={t('common.devGallery.listsTitle')}
        actionLabel={t('common.seeAll')}
        onAction={() => toast.show(t('common.seeAll'))}
      />
      <Card padding="none">
        <ListRow
          title={t('common.devGallery.rowTickets')}
          subtitle={t('common.devGallery.rowTicketsSubtitle')}
          left={<Icon name="ticket-outline" tone="primary" />}
          chevron
          onPress={() => toast.show(t('common.devGallery.rowTickets'))}
        />
        <Divider inset={spacing.lg + 22 + spacing.md} />
        <ListRow
          title={t('common.devGallery.rowPlanning')}
          subtitle={t('common.devGallery.rowPlanningSubtitle')}
          left={<Icon name="calendar-outline" tone="primary" />}
          chevron
          onPress={() => toast.show(t('common.devGallery.rowPlanning'))}
        />
        <Divider inset={spacing.lg + 22 + spacing.md} />
        <ListRow
          title={t('common.devGallery.rowChat')}
          left={<Icon name="chatbubbles-outline" tone="primary" />}
          right={<Badge count={3} accessibilityLabel={t('common.devGallery.rowChatUnread')} />}
          chevron
          onPress={() => toast.show(t('common.devGallery.rowChat'))}
        />
        <Divider inset={spacing.lg + 22 + spacing.md} />
        <ListRow
          title={t('common.devGallery.rowCurrency')}
          left={<Icon name="cash-outline" tone="secondary" />}
          right={<Text tone="secondary">EUR</Text>}
        />
        <Divider inset={spacing.lg + 22 + spacing.md} />
        <ListRow
          title={t('common.devGallery.rowWallet')}
          left={<Icon name="wallet-outline" tone="secondary" />}
          right={<SoonBadge />}
          disabled
          onPress={() => undefined}
        />
        <Divider inset={spacing.lg + 22 + spacing.md} />
        <ListRow
          title={t('common.devGallery.rowDelete')}
          left={<Icon name="trash-outline" tone="danger" />}
          destructive
          onPress={() => void askConfirm()}
        />
      </Card>

      <SectionHeader title={t('common.devGallery.sectionPeople')} />
      <Card>
        <View style={[styles.row, { gap: spacing.md, alignItems: 'center' }]}>
          <Avatar name={ME.name} color={ME.color} size={56} />
          <Avatar name={CAMILLE.name} color={CAMILLE.color} size={44} ring ringColor={colors.primary} />
          <Avatar name={MEMBERS[2].name} color={MEMBERS[2].color} />
          <Avatar name={MEMBERS[3].name} color={MEMBERS[3].color} size={28} />
          <AvatarStack users={MEMBERS} />
          <AvatarStack users={MEMBERS.slice(0, 3)} size={36} />
        </View>
      </Card>

      <SectionHeader title={t('common.devGallery.sectionVisibility')} />
      <Card>
        <View style={column}>
          <View style={row}>
            <VisibilityBadge visibility="private" />
            <VisibilityBadge visibility="group" />
            <VisibilityBadge visibility="custom" sharedWithCount={2} />
            <VisibilityBadge visibility="custom" />
          </View>
          <View style={row}>
            <VisibilityBadge visibility="private" compact />
            <VisibilityBadge visibility="group" compact />
            <VisibilityBadge visibility="custom" compact />
          </View>
          <View style={row}>
            <VisibilityBadge visibility="group" long />
            <VisibilityBadge visibility="custom" long />
          </View>
          <Divider />
          <Text variant="footnote" tone="secondary">
            {t('common.devGallery.visibilityOwner')}
          </Text>
          <VisibilityControl
            value={share}
            onChange={setShare}
            members={MEMBERS}
            ownerId={ME.id}
            currentUserId={ME.id}
            testID="visibility-owner"
          />
          <Text variant="footnote" tone="secondary">
            {t('common.devGallery.visibilityOther')}
          </Text>
          <VisibilityControl
            value={{ visibility: 'custom', sharedWith: [ME.id, MEMBERS[2].id] }}
            members={MEMBERS}
            ownerId={CAMILLE.id}
            currentUserId={ME.id}
            ownerName={CAMILLE.name}
            testID="visibility-other"
          />
        </View>
      </Card>

      <SectionHeader title={t('common.devGallery.sectionProgress')} />
      <Card>
        <View style={column}>
          <ProgressBar value={done / total} label={t('common.devGallery.progressLabel', { done, total })} />
          <ProgressBar value={done / total} tone="success" height={12} />
          <ProgressBar value={0.25} tone="accent" height={4} />
          <View style={row}>
            <Button
              title={t('common.devGallery.progressLess')}
              size="sm"
              variant="secondary"
              icon="remove"
              onPress={() => setDone((value) => Math.max(0, value - 4))}
            />
            <Button
              title={t('common.devGallery.progressMore')}
              size="sm"
              variant="tonal"
              icon="add"
              onPress={() => setDone((value) => Math.min(total, value + 4))}
            />
          </View>
        </View>
      </Card>

      <SectionHeader title={t('common.devGallery.sectionSheets')} />
      <View style={column}>
        <Button title={t('common.devGallery.openSheet')} variant="secondary" onPress={() => setSheetOpen(true)} testID="open-sheet" />
        <Button title={t('common.devGallery.openActions')} variant="secondary" onPress={() => setActionsOpen(true)} testID="open-actions" />
        <Button title={t('common.devGallery.askConfirm')} variant="secondary" onPress={() => void askConfirm()} />
      </View>

      <SectionHeader title={t('common.devGallery.sectionMessages')} />
      <View style={column}>
        <View style={row}>
          <Button title={t('common.devGallery.showToastDefault')} size="sm" variant="secondary" onPress={() => toast.show(t('common.devGallery.toastDefault'), { icon: 'link' })} testID="toast-default" />
          <Button title={t('common.devGallery.showToastSuccess')} size="sm" variant="secondary" onPress={() => toast.show(t('common.devGallery.toastSuccess'), { tone: 'success' })} />
          <Button title={t('common.devGallery.showToastDanger')} size="sm" variant="secondary" onPress={() => toast.show(t('common.devGallery.toastDanger'), { tone: 'danger' })} />
        </View>
        <View style={[row, styles.center]}>
          <Badge text={t('common.devGallery.badgeNew')} tone="primary" />
          <Badge text={t('common.devGallery.badgePaid')} tone="success" />
          <Badge text={t('common.devGallery.badgeLate')} tone="danger" />
          <Badge text={t('common.optional')} />
          <Badge count={3} />
          <Badge count={128} />
          <SoonBadge />
        </View>
      </View>

      <SectionHeader title={t('common.devGallery.sectionEmpty')} />
      <View style={column}>
        <Card>
          <EmptyState
            icon="wallet-outline"
            title={t('common.devGallery.emptyTitle')}
            message={t('common.devGallery.emptyMessage')}
            actionLabel={t('common.devGallery.emptyAction')}
            onAction={() => toast.show(t('common.devGallery.emptyAction'))}
          />
        </Card>
        <Card>
          <EmptyState
            image={COVERS.beach}
            title={t('common.devGallery.emptyImageTitle')}
            message={t('common.devGallery.emptyImageMessage')}
          />
        </Card>
      </View>

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t('common.devGallery.sheetTitle')}
        footer={<Button title={t('common.create')} onPress={() => setSheetOpen(false)} fullWidth />}>
        <View style={column}>
          <Text tone="secondary">{t('common.devGallery.sheetBody')}</Text>
          <TextField
            label={t('common.devGallery.fieldNameLabel')}
            placeholder={t('common.devGallery.fieldNamePlaceholder')}
            value={tripName}
            onChangeText={setTripName}
          />
        </View>
      </Sheet>
      <ActionSheet
        visible={actionsOpen}
        onClose={() => setActionsOpen(false)}
        title={t('common.devGallery.actionsTitle')}
        actions={actions}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  center: { alignItems: 'center' },
  swatch: { width: 72, gap: 4 },
  swatchColor: { height: 44, borderWidth: StyleSheet.hairlineWidth },
});
