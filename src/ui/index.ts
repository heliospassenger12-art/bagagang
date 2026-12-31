/**
 * Design system de BagaGang : tout s'importe depuis `@/ui`.
 *
 *   import { Button, Card, Screen, Text, useTheme } from '@/ui';
 */

// Thème
export { AlertDot } from './AlertDot';
export * from './theme';
export * from './tones';
export * from './tileColors';
export { iconColors, pageColors, type PageLook } from './iconColors';
export { homeColors, memoryColors, roundColor, stayColors } from './familyColors';
export * from './globeColors';
export { motion } from './motion';
export { AppThemeProvider, navigationTheme, useTheme, type AppThemeProviderProps } from './ThemeProvider';
export { useBarColor } from './barColor';
export { KEYBOARD_DISMISS } from './keyboard';
export { useBackCloses } from './useBackCloses';
export { useReveal } from './useReveal';
export { useSafeInsets } from './useSafeInsets';
export { a11yState, type A11yStateInput, type A11yStateProps } from './a11y';

// Texte et icônes
export { Text, type TextProps, type TextVariant, type TextWeight } from './Text';
export { BrandTitle, useBrandFont, Wordmark, type BrandTitleProps } from './BrandText';
export { KineticTitle } from './KineticTitle';
export { CountUp } from './CountUp';
export { brand } from './brand';
export { Rays } from './Rays';
export { PaperPlane } from './PaperPlane';
export { PlaneTrail } from './PlaneTrail';
export { RemoteImage } from './RemoteImage';
export { Icon, type IconName, type IconProps } from './Icon';
export { IconTile, solid, type IconTileProps } from './IconTile';

// Structure d'écran
export { Screen, type ScreenEdge, type ScreenProps } from './Screen';
export { HeaderEdges, OnBand } from './bandContext';
export { ScreenHeader, type ScreenHeaderProps } from './ScreenHeader';
export { StickerTile, StickerTiles, type StickerTileProps } from './StickerTile';
export { StickerTop, type StickerTopProps } from './StickerTop';
export { SectionHeader, type SectionHeaderProps } from './SectionHeader';
export { Divider, type DividerProps } from './Divider';
export { Card, type CardPadding, type CardProps } from './Card';

// Boutons
export { PressableScale, type PressableScaleProps } from './PressableScale';
export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './Button';
export { RoundIcon } from './RoundIcon';
export { GlassButton, type GlassButtonProps } from './GlassButton';
export { HitZone } from './HitZone';
export { IconButton, type IconButtonProps, type IconButtonSize } from './IconButton';
export { Fab, FAB_CLEARANCE, useFabAside, type FabProps } from './Fab';

// Saisie et choix
export { TextField, type TextFieldProps, type TextFieldRef } from './TextField';
export { lastPickedDate, useDateScope } from './dateAnchor';
export { DateField, formatDateFieldValue, type DateFieldMode, type DateFieldProps } from './DateField';
export { SegmentedControl, type SegmentedControlProps, type SegmentedOption } from './SegmentedControl';
export { CategoryTile, CategoryTiles, type CategoryTileOption, type CategoryTileProps, type CategoryTilesProps } from './CategoryTiles';
export { SubTabs, type SubTabOption, type SubTabsProps } from './SubTabs';
export { FramedTile, type FramedTileProps } from './FramedTile';
export { SurpriseTile, type SurpriseTileProps } from './SurpriseTile';
export { ChoiceTiles, type ChoiceTileOption, type ChoiceTilesProps } from './ChoiceTiles';
export { Chip, type ChipProps } from './Chip';
export { SwitchRow, type SwitchRowProps } from './SwitchRow';
export { SelectRow, type SelectRowProps } from './SelectRow';
export { CheckCircle, type CheckCircleProps } from './CheckCircle';

// Listes et informations
export { ListRow, type ListRowProps } from './ListRow';
export { Avatar, type AvatarProps } from './Avatar';
export { AvatarPicture } from './AvatarPicture';
export { figureOf, flightOf, moveOf, portraitOf, tileOf } from './avatarPictures';
export { avatarSectionColors, avatarTile } from './avatarColors';
export { initialsOf } from './initials';
export { AvatarStack, type AvatarStackProps, type AvatarStackUser } from './AvatarStack';
export { Badge, type BadgeProps } from './Badge';
export { InfoButton, type InfoButtonProps } from './InfoButton';
export { MoreOptions, type MoreOptionsProps } from './MoreOptions';
export { SoonBadge, type SoonBadgeProps } from './SoonBadge';
export { ProgressBar, type ProgressBarProps } from './ProgressBar';
export { RangeSlider, type RangeSliderProps } from './RangeSlider';
export { EmptyState, type EmptyStateProps } from './EmptyState';

// Privé / partagé
export { VisibilityBadge, type VisibilityBadgeProps } from './VisibilityBadge';
export { VisibilityPicker, type VisibilityPickerProps } from './VisibilityPicker';
export { VisibilityControl, type VisibilityControlProps } from './VisibilityControl';
export { VISIBILITY_ORDER, visibilityMeta, type VisibilityMeta } from './visibilityMeta';
export { resolveShareDraft, sameShare } from './shareDraft';

// Feuilles, menus, messages
export { Sheet, type SheetProps } from './Sheet';
export { ActionSheet, type ActionSheetAction, type ActionSheetProps } from './ActionSheet';
export { ToastProvider, useToast, type ToastApi, type ToastOptions, type ToastProviderProps, type ToastTone } from './Toast';
export { confirm, type ConfirmOptions } from './confirm';

// Illustrations embarquées
export * from './covers';
export { STICKER_PICTURES } from './stickers';
