# Design system — aide-mémoire

Tout s'importe depuis `@/ui`. La galerie `/dev/ui` (Réglages → Galerie des composants) montre chaque composant.
Ce fichier résume les signatures ; en cas de doute, le fichier du composant fait foi.

Règles d'usage à connaître :

- `useToast()` renvoie `{ show(message, { tone?, icon? }) }`. Les toasts sont dessinés dans la vue racine : sur iPhone
  ils passent **sous** une `Sheet` ouverte ou un écran présenté en « modal ». Afficher le toast après la fermeture de la
  feuille, ou une erreur dans la feuille elle-même ; ne pas utiliser `presentation: 'modal'` pour une route.
- `Sheet`, `ActionSheet`, `VisibilityPicker` restent **toujours montés** ; on pilote `visible`. Une `Sheet` qui s'ouvre
  referme le clavier (sinon il la recouvrirait sur iPhone).
- `Fab` se passe dans `<Screen floating={...}>` ; dans un onglet : `<Screen edges={['top']}>` et `<Fab safeArea={false} />`.
- `VisibilityControl` joue déjà le retour haptique et le toast « partagé / repassé en privé ».
- `CheckCircle` joue déjà le retour haptique.
- Sur un `Pressable` maison, étaler `a11yState({ selected, checked, disabled })` (nécessaire pour le web).
- `DateField` manipule des `Date` à l'heure locale du téléphone : convertir avec `toISODate` / `pickerDateToUtc`
  (`src/domain/dates.ts`), jamais avec `toISOString().slice(0, 10)`.

```ts
// Import everything from '@/ui' (src/ui/index.ts). Haptics from '@/services/haptics'.
// `style?` is StyleProp<ViewStyle> unless noted; `testID?: string` exists wherever listed.

// ---------- src/services/haptics.ts ----------
export const haptics: { selection(): void; light(): void; medium(): void; success(): void; warning(): void; error(): void }; // no-op on web, never throws
export type HapticKind = 'selection' | 'light' | 'medium' | 'success' | 'warning' | 'error';

// ---------- theme ----------
export interface ThemeColors { background; surface; surfaceAlt; border; text; textSecondary; textTertiary; primary; onPrimary; primarySoft; accent; onAccent; accentSoft; success; onSuccess; successSoft; warning; onWarning; warningSoft; danger; onDanger; dangerSoft; private; privateSoft; shared; sharedSoft; custom; customSoft; overlay; scrim; onMedia; inverseSurface; onInverseSurface; pressed } // all string
export const lightColors: ThemeColors; export const darkColors: ThemeColors;
export const spacing: { xs: 4; sm: 8; md: 12; lg: 16; xl: 24; xxl: 32 }; export type SpacingKey = keyof typeof spacing;
export const radius: { sm: 8; md: 12; lg: 16; xl: 24; pill: 999 }; export type RadiusKey = keyof typeof radius;
export type FontWeight = '400' | '500' | '600' | '700';
export interface TypographyStyle { fontSize: number; lineHeight: number; fontWeight: FontWeight; letterSpacing: number }
export const typography: Record<'largeTitle'|'title'|'title2'|'headline'|'body'|'callout'|'subhead'|'footnote'|'caption', TypographyStyle>;
export type TypographyVariant = keyof typeof typography;
export interface ThemeShadows { none: ViewStyle; sm: ViewStyle; md: ViewStyle; lg: ViewStyle } // boxShadow; sm/md are empty in dark
export interface Theme { dark: boolean; scheme: 'light' | 'dark'; colors: ThemeColors; spacing: typeof spacing; radius: typeof radius; typography: typeof typography; shadow: ThemeShadows }
export const lightTheme: Theme; export const darkTheme: Theme;
export const hairline: number;
export function elevation(theme: Theme, level?: 'sm' | 'md' | 'lg'): ViewStyle; // shadow in light, hairline border in dark
export function textStyle(variant: TypographyVariant): TextStyle;
export function readableOn(hexColor: string): string; // readable ink on a hex background (avatar colours)
export type TextTone = 'default'|'secondary'|'tertiary'|'primary'|'accent'|'danger'|'success'|'warning'|'onPrimary'|'onAccent'|'inverse'; // 'inverse' = white text for photos/dark scrims, in BOTH themes
export function textToneColor(theme: Theme, tone: TextTone): string;
export type Tone = 'neutral'|'primary'|'accent'|'success'|'warning'|'danger'|'private';
export interface TonePalette { fg: string; soft: string; solid: string; onSolid: string }
export function tonePalette(theme: Theme, tone: Tone): TonePalette;
export const motion: { fast: 120; base: 180; slow: 250; easeOut; easeSheet }; // Reanimated easings
export function AppThemeProvider(props: { children: ReactNode }): JSX.Element; // system scheme overridden by session.themePreference; also renders expo-status-bar
export interface AppThemeProviderProps { children: ReactNode }
export function useTheme(): Theme; // lightTheme when no provider
export function navigationTheme(theme: Theme): import('expo-router').Theme; // <ThemeProvider value={navigationTheme(theme)}>
export function useSafeInsets(): EdgeInsets; // like useSafeAreaInsets but returns zeros without a provider
export function a11yState(state: { checked?: boolean; selected?: boolean; disabled?: boolean; busy?: boolean }): A11yStateProps; // spread on a Pressable: accessibilityState + aria-* (needed on web)
export interface A11yStateInput; export interface A11yStateProps;

// ---------- text & icons ----------
export type TextVariant = TypographyVariant; export type TextWeight = 'regular'|'medium'|'semibold'|'bold';
export interface TextProps extends RNTextProps { variant?: TextVariant /* 'body' */; tone?: TextTone /* 'default' */; weight?: TextWeight; align?: 'left'|'center'|'right'; strike?: boolean }
export function Text(props: TextProps): JSX.Element;
export type IconName = keyof typeof Ionicons.glyphMap;
export interface IconProps { name: IconName; size?: number /* 22 */; color?: string; tone?: TextTone; style?: StyleProp<TextStyle>; accessibilityLabel?: string }
export function Icon(props: IconProps): JSX.Element;

// ---------- screen structure ----------
export type ScreenEdge = 'top'|'right'|'bottom'|'left';
export interface ScreenProps { children?: ReactNode; scroll?: boolean /* false */; padded?: boolean /* true = 16pt sides */; edges?: readonly ScreenEdge[] /* ['top','bottom']; use ['top'] inside tabs */; keyboardAvoiding?: boolean; header?: ReactNode /* fixed, always side-padded */; footer?: ReactNode /* sticky bottom, carries bottom inset */; floating?: ReactNode /* overlay slot for Fab */; contentContainerStyle?; style?; testID? }
export function Screen(props: ScreenProps): JSX.Element;
export interface ScreenHeaderProps { title: string; subtitle?: string; large?: boolean; back?: boolean | (() => void) /* true = router.back(), falls back to router.replace('/') */; right?: ReactNode }
export function ScreenHeader(props: ScreenHeaderProps): JSX.Element;
export interface SectionHeaderProps { title: string; actionLabel?: string; onAction?: () => void; style? }
export function SectionHeader(props: SectionHeaderProps): JSX.Element; // title2, marginTop 24 / marginBottom 8
export interface DividerProps { inset?: number; spacing?: SpacingKey; style? }
export function Divider(props: DividerProps): JSX.Element;
export type CardPadding = 'none'|'sm'|'md'|'lg'; // 0 / 12 / 16 / 24
export interface CardProps { children?: ReactNode; onPress?: () => void; padding?: CardPadding /* 'md' */; elevated?: boolean /* true; false = hairline border */; style?; accessibilityLabel?: string; testID? }
export function Card(props: CardProps): JSX.Element;

// ---------- buttons ----------
// `hitSlop` ne fait rien dans un navigateur : PressableScale pose HitZone ; un Pressable nu la pose lui-même, en premier enfant.
export function HitZone(props: { slop?: number | null | Insets }): JSX.Element | null;
export interface PressableScaleProps extends Omit<PressableProps, 'style'|'children'> { children?: ReactNode; style?; scaleTo?: number /* 0.97 */; haptic?: HapticKind; disabledOpacity?: number /* 0.45 */ }
export function PressableScale(props: PressableScaleProps): JSX.Element;
export type ButtonVariant = 'primary'|'secondary'|'tonal'|'ghost'|'danger'; export type ButtonSize = 'sm'|'md'|'lg';
export interface ButtonProps { title: string; onPress: () => void; variant?: ButtonVariant /* 'primary' */; size?: ButtonSize /* 'md' */; icon?: IconName; iconRight?: IconName; loading?: boolean; disabled?: boolean; fullWidth?: boolean /* alignSelf:'stretch' */; haptic?: HapticKind; accessibilityLabel?: string; style?; testID? }
export function Button(props: ButtonProps): JSX.Element;
export type IconButtonSize = 'sm'|'md'|'lg'; // 32 / 40 / 48
export interface IconButtonProps { icon: IconName; onPress: () => void; accessibilityLabel: string; tone?: TextTone; size?: IconButtonSize /* 'md' */; filled?: boolean /* with tone 'inverse' = dark scrim for photos */; disabled?: boolean; haptic?: HapticKind; style?; testID? }
export function IconButton(props: IconButtonProps): JSX.Element;
export interface FabProps { icon: IconName; label?: string; onPress: () => void; accessibilityLabel: string; bottomOffset?: number; safeArea?: boolean /* true; pass false inside tabs */; haptic?: HapticKind /* 'light' */; style?; testID? }
export function Fab(props: FabProps): JSX.Element; // position absolute; use <Screen floating={<Fab/>}>

// ---------- inputs & choices ----------
export type TextFieldRef = ComponentRef<typeof TextInput>;
export interface TextFieldProps extends Omit<TextInputProps, 'style'> { label?: string; error?: string; helper?: string; left?: ReactNode; right?: ReactNode; containerStyle?; ref?: Ref<TextFieldRef> }
export function TextField(props: TextFieldProps): JSX.Element;
export type DateFieldMode = 'date'|'time'|'datetime';
export interface DateFieldProps { label?: string; value: Date | null; onChange: (date: Date) => void /* local wall time, seconds 0, local midnight in 'date' mode */; mode?: DateFieldMode /* 'date' */; minimumDate?: Date; maximumDate?: Date; placeholder?: string; error?: string; helper?: string; disabled?: boolean; style?; testID? }
export function DateField(props: DateFieldProps): JSX.Element;
export function formatDateFieldValue(date: Date, mode: DateFieldMode): string; // 'mer. 12 mai 2027 à 08:30'
export interface SegmentedOption<T extends string> { value: T; label: string; icon?: IconName }
export interface SegmentedControlProps<T extends string> { options: readonly SegmentedOption<T>[]; value: T; onChange: (value: T) => void; accessibilityLabel?: string; style?; testID? }
export function SegmentedControl<T extends string>(props: SegmentedControlProps<T>): JSX.Element;
// Réglage de formulaire = SegmentedControl ; sous-onglets d'un écran = SubTabs (pastilles colorées avec icône).
export interface SubTabOption<T extends string> { value: T; label: string; icon: IconName; tone?: Tone; badge?: number }
export interface SubTabsProps<T extends string> { options: readonly SubTabOption<T>[]; value: T; onChange: (value: T) => void; accessibilityLabel?: string; style?; testID? }
export function SubTabs<T extends string>(props: SubTabsProps<T>): JSX.Element;
// Une catégorie parmi beaucoup (thèmes d'Explorer) = CategoryTiles : tuiles colorées sur deux rangées qui défilent.
export interface CategoryTileOption<T extends string> { value: T; label: string; icon: IconName; tone?: Tone; testID?: string }
export interface CategoryTilesProps<T extends string> { options: readonly CategoryTileOption<T>[]; value: T; onChange: (value: T) => void; accessibilityLabel: string; testID? }
export function CategoryTiles<T extends string>(props: CategoryTilesProps<T>): JSX.Element;
// Une grande porte d'entrée (accueil, anciens voyages) = StickerTile dans StickerTiles : couleur franche, rayons, autocollant de la maison, deux par ligne.
// D'un nombre impair, la première est `wide`. Couleurs : `homeColors`, `memoryColors` ; ce qui n'en a pas à soi prend `roundColor(index)`.
export interface StickerTileProps { label: string; hint?: string /* seulement si wide */; colors: { fill: string; ink: string }; sticker?: PictureStickerId; children?: ReactNode /* à la place de l'autocollant */; wide?: boolean; tall?: boolean; disabled?: boolean; onPress: () => void; accessibilityLabel?: string; testID? }
export function StickerTile(props: StickerTileProps): JSX.Element;
export function StickerTiles(props: { children: ReactNode }): JSX.Element;
export interface ChipProps { label: string; selected?: boolean; onPress?: () => void /* none = static tag */; icon?: IconName; tone?: Tone /* 'primary' */; disabled?: boolean; accessibilityLabel?: string; style?; testID? }
export function Chip(props: ChipProps): JSX.Element;
export interface SwitchRowProps { label: string; description?: string; value: boolean; onValueChange: (value: boolean) => void; icon?: IconName; disabled?: boolean; style?; testID? }
export function SwitchRow(props: SwitchRowProps): JSX.Element;
export interface SelectRowProps { title: string; subtitle?: string; left?: ReactNode; selected: boolean; onPress: () => void; kind?: 'radio'|'checkbox' /* 'radio' */; disabled?: boolean; style?; testID? }
export function SelectRow(props: SelectRowProps): JSX.Element;
export interface CheckCircleProps { checked: boolean; onToggle?: (next: boolean) => void; size?: number /* 28 */; disabled?: boolean; accessibilityLabel: string; style?; testID? }
export function CheckCircle(props: CheckCircleProps): JSX.Element; // haptics.success() on check, haptics.light() on uncheck

// ---------- lists & info ----------
export interface ListRowProps { title: string; subtitle?: string; left?: ReactNode; right?: ReactNode; onPress?: () => void; onLongPress?: () => void; chevron?: boolean; destructive?: boolean; disabled?: boolean; accessibilityLabel?: string; style?; testID? }
export function ListRow(props: ListRowProps): JSX.Element; // no background: place in <Card padding="none">
export interface AvatarProps { name: string; color: string; size?: number /* 36 */; ring?: boolean; ringColor?: string; style? }
export function Avatar(props: AvatarProps): JSX.Element;
export function initialsOf(name: string): string;
export interface AvatarStackUser { id: string; name: string; color: string }
export interface AvatarStackProps { users: readonly AvatarStackUser[]; max?: number /* 4 */; size?: number /* 28 */; ringColor?: string; style? }
export function AvatarStack(props: AvatarStackProps): JSX.Element | null;
export interface BadgeProps { text?: string; count?: number /* hidden when <= 0 */; max?: number /* 99 */; tone?: Tone; accessibilityLabel?: string; style? }
export function Badge(props: BadgeProps): JSX.Element | null;
export interface SoonBadgeProps { style? }
export function SoonBadge(props: SoonBadgeProps): JSX.Element;
export interface ProgressBarProps { value: number /* 0..1, clamped */; tone?: Tone /* 'primary' */; height?: number /* 8 */; label?: string; accessibilityLabel?: string; style?; testID? }
export function ProgressBar(props: ProgressBarProps): JSX.Element;
export interface EmptyStateProps { icon?: IconName; image?: ImageSourcePropType; title: string; message?: string; actionLabel?: string; onAction?: () => void; style?; testID? }
export function EmptyState(props: EmptyStateProps): JSX.Element;

// ---------- private / shared ----------
export interface VisibilityBadgeProps { visibility: Visibility; sharedWithCount?: number; compact?: boolean; long?: boolean /* full label */; onPress?: () => void; editable?: boolean /* true; only changes the a11y hint */; style?; testID? }
export function VisibilityBadge(props: VisibilityBadgeProps): JSX.Element;
export interface VisibilityPickerProps { visible: boolean; onClose: () => void; value: ShareSettings; onChange: (next: ShareSettings) => void; members: User[]; ownerId: ID; canEdit: boolean; ownerName?: string; allowCustom?: boolean /* true */; title?: string }
export function VisibilityPicker(props: VisibilityPickerProps): JSX.Element; // on save: onChange(normalized) then onClose()
export interface VisibilityControlProps { value: ShareSettings; onChange?: (next: ShareSettings) => void | Promise<void>; members: User[]; ownerId: ID; currentUserId: ID; ownerName?: string; compact?: boolean; long?: boolean; allowCustom?: boolean; describeError?: (error: unknown) => string /* texte du toast si onChange échoue */; style?; testID? }
export function VisibilityControl(props: VisibilityControlProps): JSX.Element; // canEdit = ownerId === currentUserId && !!onChange; light haptic + toast built in; error toast if onChange rejects
export interface VisibilityMeta { icon: IconName; color: string; soft: string; label: string; shortLabel: string; hint: string }
export function visibilityMeta(theme: Theme, visibility: Visibility): VisibilityMeta;
export const VISIBILITY_ORDER: readonly Visibility[]; // ['private','group','custom']
export function resolveShareDraft(draft: ShareSettings, memberIds: readonly ID[], ownerId: ID): ShareSettings; // output is a fixed point of normalizeShare
export function sameShare(a: ShareSettings, b: ShareSettings): boolean;

// ---------- sheets, menus, messages ----------
export interface SheetProps { visible: boolean; onClose: () => void; title?: string; children?: ReactNode; scroll?: boolean; footer?: ReactNode; padded?: boolean /* true */; onClosed?: () => void /* after it has really disappeared */; testID? }
export function Sheet(props: SheetProps): JSX.Element;
export interface ActionSheetAction { key: string; label: string; icon?: IconName; onPress: () => void; destructive?: boolean; disabled?: boolean; soon?: boolean }
export interface ActionSheetProps { visible: boolean; onClose: () => void; title?: string; actions: readonly ActionSheetAction[] }
export function ActionSheet(props: ActionSheetProps): JSX.Element; // calls onClose() first, runs action.onPress after the sheet has closed
export type ToastTone = 'default'|'success'|'danger';
export interface ToastOptions { tone?: ToastTone; icon?: IconName }
export interface ToastApi { show: (message: string, options?: ToastOptions) => void }
export interface ToastProviderProps { children: ReactNode }
export function ToastProvider(props: ToastProviderProps): JSX.Element;
export function useToast(): ToastApi; // const toast = useToast(); toast.show('Copié', { tone: 'success' }); no-op without provider
export interface ConfirmOptions { title: string; message?: string; confirmLabel?: string; cancelLabel?: string; destructive?: boolean }
export function confirm(options: ConfirmOptions): Promise<boolean>; // Alert.alert on native, window.confirm on web

// ---------- unchanged (src/ui/covers.ts) ----------
export const COVERS: Record<CoverKey, ImageSourcePropType>; export const COVER_KEYS: CoverKey[]; export const COVER_BY_TRIP_TYPE: Record<TripType, CoverKey>; export const ONBOARDING_IMAGES: ImageSourcePropType[];

// ---------- not re-exported from '@/ui' ----------
// '@/ui/gallery/UiGallery': export function UiGallery(): JSX.Element  (screen behind route /dev/ui; default export of src/app/dev/ui.tsx wraps it in AppThemeProvider + ToastProvider)

// ---------- i18n keys added (src/i18n/fr/common.ts) ----------
// common.visibility.{changeHint, viewHint, peopleCount.one/.other, customEmptyHint, onlyOwnerCanChangeGeneric, privateOfOtherHint, sharedWithTitle}
// common.ui.{confirm, chooseDate, chooseTime, chooseDateTime, dateTimeAt, dismissMessage, progressPercent, moreCount, othersCount.one/.other}
// common.devGallery.* (gallery only)
```
