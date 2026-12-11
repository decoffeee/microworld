"use client";

/**
 * Opt-in subpath: `@peppermint/ui/icons`.
 *
 * Phosphor is the only icon library in the repo (see CLAUDE.md). It sits on a
 * subpath rather than in the main barrel so that consumers rendering no icons
 * do not carry the library in their module graph.
 *
 * **Why this barrel is curated rather than `export * from "@phosphor-icons/react"`.**
 * That package declares `"type": "module"` but writes extensionless relative
 * specifiers inside its own `.d.ts` files (`export * from './csr/Acorn'`).
 * `moduleResolution: "nodenext"` — what this repo uses — cannot resolve those,
 * and an unresolved `export *` contributes no names rather than failing: with
 * a star re-export, `keyof typeof import("@phosphor-icons/react")` measures as
 * exactly `"IconContext" | "IconBase" | "SSR"`, and every icon is missing with
 * no diagnostic until something imports one. The per-icon subpaths
 * (`@phosphor-icons/react/Sun`) resolve correctly, so the wrapper re-exports
 * through those instead.
 *
 * **Adding an icon.** Add one `export` line below, alphabetically. This is the
 * same rule the Mantine wrapper follows: if `@peppermint/ui` does not
 * re-export what you need, add it to the wrapper first.
 *
 * Names carry the `Icon` suffix — the unsuffixed aliases are deprecated
 * upstream. Default weight is `regular`; give meaningful icons an `aria-label`.
 *
 * ```tsx
 * import { HouseIcon } from "@peppermint/ui/icons";
 *
 * <HouseIcon aria-label="Home" />
 * ```
 */

// `@phosphor-icons/react/lib` is types-only in the published package — its
// `exports` entry points at a `dist/lib/index.es.js` that does not exist, so a
// value import from it type-checks and then fails at bundle time. Types come
// from there (erased before anything tries to resolve it); the two runtime
// values come from the deep paths that do ship a file.
export type { Icon, IconProps, IconWeight } from "@phosphor-icons/react/lib";
export { default as IconBase } from "@phosphor-icons/react/dist/lib/IconBase";
export { IconContext } from "@phosphor-icons/react/dist/lib/context";

// Brand glyphs, for identity-provider buttons only. Phosphor draws these as
// single-path monochrome marks in `currentColor`, not as the providers' own
// multicolour logos — which is the point: one icon library, one weight, one
// colour behaviour. If a provider's brand guidelines are ever contractually
// binding on this product, that is an asset to ship, not an icon to import.
export { AppleLogoIcon } from "@phosphor-icons/react/AppleLogo";
export { ArchiveIcon } from "@phosphor-icons/react/Archive";
export { ArrowBendUpRightIcon } from "@phosphor-icons/react/ArrowBendUpRight";
export { ArrowClockwiseIcon } from "@phosphor-icons/react/ArrowClockwise";
export { ArrowDownIcon } from "@phosphor-icons/react/ArrowDown";
export { ArrowDownRightIcon } from "@phosphor-icons/react/ArrowDownRight";
export { ArrowLeftIcon } from "@phosphor-icons/react/ArrowLeft";
// The pair a collapse toggle flips between: `|<-` and `->|`. Phosphor draws the
// bar as the edge being moved to, so left is "pull it in" and right is "push it
// out" — which is why they read as collapse and expand rather than as back and
// forward.
export { ArrowLineLeftIcon } from "@phosphor-icons/react/ArrowLineLeft";
export { ArrowLineRightIcon } from "@phosphor-icons/react/ArrowLineRight";
export { ArrowRightIcon } from "@phosphor-icons/react/ArrowRight";
export { ArrowSquareOutIcon } from "@phosphor-icons/react/ArrowSquareOut";
export { ArrowUpIcon } from "@phosphor-icons/react/ArrowUp";
export { ArrowUUpLeftIcon } from "@phosphor-icons/react/ArrowUUpLeft";
export { ArrowUpRightIcon } from "@phosphor-icons/react/ArrowUpRight";
export { ArrowsDownUpIcon } from "@phosphor-icons/react/ArrowsDownUp";
export { ArrowsLeftRightIcon } from "@phosphor-icons/react/ArrowsLeftRight";
export { ArrowsOutSimpleIcon } from "@phosphor-icons/react/ArrowsOutSimple";
export { ArticleIcon } from "@phosphor-icons/react/Article";
export { AtIcon } from "@phosphor-icons/react/At";
export { BarcodeIcon } from "@phosphor-icons/react/Barcode";
export { BellIcon } from "@phosphor-icons/react/Bell";
export { BookmarkSimpleIcon } from "@phosphor-icons/react/BookmarkSimple";
export { BooksIcon } from "@phosphor-icons/react/Books";
export { BroomIcon } from "@phosphor-icons/react/Broom";
export { BuildingsIcon } from "@phosphor-icons/react/Buildings";
export { CalendarBlankIcon } from "@phosphor-icons/react/CalendarBlank";
export { CalendarDotIcon } from "@phosphor-icons/react/CalendarDot";
export { CalendarIcon } from "@phosphor-icons/react/Calendar";
export { CameraIcon } from "@phosphor-icons/react/Camera";
export { CaretCircleDownIcon } from "@phosphor-icons/react/CaretCircleDown";
export { CaretDownIcon } from "@phosphor-icons/react/CaretDown";
export { CaretLeftIcon } from "@phosphor-icons/react/CaretLeft";
export { CaretRightIcon } from "@phosphor-icons/react/CaretRight";
export { CaretUpIcon } from "@phosphor-icons/react/CaretUp";
export { CaretUpDownIcon } from "@phosphor-icons/react/CaretUpDown";
export { ChartBarIcon } from "@phosphor-icons/react/ChartBar";
export { ChartDonutIcon } from "@phosphor-icons/react/ChartDonut";
export { ChartLineUpIcon } from "@phosphor-icons/react/ChartLineUp";
export { ChatCircleTextIcon } from "@phosphor-icons/react/ChatCircleText";
export { ChatTextIcon } from "@phosphor-icons/react/ChatText";
export { CheckCircleIcon } from "@phosphor-icons/react/CheckCircle";
export { CheckIcon } from "@phosphor-icons/react/Check";
export { CircleDashedIcon } from "@phosphor-icons/react/CircleDashed";
export { CircleHalfIcon } from "@phosphor-icons/react/CircleHalf";
export { ClipboardTextIcon } from "@phosphor-icons/react/ClipboardText";
export { ClockCounterClockwiseIcon } from "@phosphor-icons/react/ClockCounterClockwise";
export { ClockIcon } from "@phosphor-icons/react/Clock";
export { CloudArrowUpIcon } from "@phosphor-icons/react/CloudArrowUp";
export { ColumnsIcon } from "@phosphor-icons/react/Columns";
export { CopySimpleIcon } from "@phosphor-icons/react/CopySimple";
export { CubeIcon } from "@phosphor-icons/react/Cube";
export { CreditCardIcon } from "@phosphor-icons/react/CreditCard";
export { DatabaseIcon } from "@phosphor-icons/react/Database";
export { DeviceMobileIcon } from "@phosphor-icons/react/DeviceMobile";
export { DotOutlineIcon } from "@phosphor-icons/react/DotOutline";
export { DotsThreeIcon } from "@phosphor-icons/react/DotsThree";
export { DotsThreeVerticalIcon } from "@phosphor-icons/react/DotsThreeVertical";
export { DownloadSimpleIcon } from "@phosphor-icons/react/DownloadSimple";
export { EnvelopeSimpleIcon } from "@phosphor-icons/react/EnvelopeSimple";
export { EyeIcon } from "@phosphor-icons/react/Eye";
export { EyeSlashIcon } from "@phosphor-icons/react/EyeSlash";
export { FacebookLogoIcon } from "@phosphor-icons/react/FacebookLogo";
export { FileArrowUpIcon } from "@phosphor-icons/react/FileArrowUp";
export { FileIcon } from "@phosphor-icons/react/File";
export { FilePlusIcon } from "@phosphor-icons/react/FilePlus";
export { FileTextIcon } from "@phosphor-icons/react/FileText";
export { FilesIcon } from "@phosphor-icons/react/Files";
export { FingerprintIcon } from "@phosphor-icons/react/Fingerprint";
export { FlagBannerIcon } from "@phosphor-icons/react/FlagBanner";
export { FlagIcon } from "@phosphor-icons/react/Flag";
export { FloppyDiskIcon } from "@phosphor-icons/react/FloppyDisk";
export { FolderIcon } from "@phosphor-icons/react/Folder";
export { FunnelIcon } from "@phosphor-icons/react/Funnel";
export { GaugeIcon } from "@phosphor-icons/react/Gauge";
export { GavelIcon } from "@phosphor-icons/react/Gavel";
export { GearIcon } from "@phosphor-icons/react/Gear";
export { GitMergeIcon } from "@phosphor-icons/react/GitMerge";
export { GlobeSimpleIcon } from "@phosphor-icons/react/GlobeSimple";
// See the note on `AppleLogoIcon` above.
export { GoogleLogoIcon } from "@phosphor-icons/react/GoogleLogo";
export { HandshakeIcon } from "@phosphor-icons/react/Handshake";
export { HardDrivesIcon } from "@phosphor-icons/react/HardDrives";
export { HashIcon } from "@phosphor-icons/react/Hash";
export { HeadsetIcon } from "@phosphor-icons/react/Headset";
export { HeartIcon } from "@phosphor-icons/react/Heart";
export { HourglassMediumIcon } from "@phosphor-icons/react/HourglassMedium";
export { HouseIcon } from "@phosphor-icons/react/House";
export { IdentificationCardIcon } from "@phosphor-icons/react/IdentificationCard";
export { ImageIcon } from "@phosphor-icons/react/Image";
export { InfoIcon } from "@phosphor-icons/react/Info";
export { InstagramLogoIcon } from "@phosphor-icons/react/InstagramLogo";
export { KanbanIcon } from "@phosphor-icons/react/Kanban";
export { KeyIcon } from "@phosphor-icons/react/Key";
export { LeafIcon } from "@phosphor-icons/react/Leaf";
export { LightningIcon } from "@phosphor-icons/react/Lightning";
export { LinkBreakIcon } from "@phosphor-icons/react/LinkBreak";
export { LinkSimpleIcon } from "@phosphor-icons/react/LinkSimple";
export { ListChecksIcon } from "@phosphor-icons/react/ListChecks";
export { LockKeyIcon } from "@phosphor-icons/react/LockKey";
export { LockSimpleIcon } from "@phosphor-icons/react/LockSimple";
export { MagnifyingGlassIcon } from "@phosphor-icons/react/MagnifyingGlass";
export { MailboxIcon } from "@phosphor-icons/react/Mailbox";
export { MapPinIcon } from "@phosphor-icons/react/MapPin";
export { MegaphoneIcon } from "@phosphor-icons/react/Megaphone";
export { MegaphoneSimpleIcon } from "@phosphor-icons/react/MegaphoneSimple";
export { MinusIcon } from "@phosphor-icons/react/Minus";
export { MoonIcon } from "@phosphor-icons/react/Moon";
export { NoteIcon } from "@phosphor-icons/react/Note";
export { NotePencilIcon } from "@phosphor-icons/react/NotePencil";
export { PackageIcon } from "@phosphor-icons/react/Package";
export { PaperPlaneTiltIcon } from "@phosphor-icons/react/PaperPlaneTilt";
export { PaperclipIcon } from "@phosphor-icons/react/Paperclip";
export { PauseIcon } from "@phosphor-icons/react/Pause";
export { PauseCircleIcon } from "@phosphor-icons/react/PauseCircle";
export { PencilIcon } from "@phosphor-icons/react/Pencil";
export { PencilSimpleIcon } from "@phosphor-icons/react/PencilSimple";
export { PercentIcon } from "@phosphor-icons/react/Percent";
export { PhoneIcon } from "@phosphor-icons/react/Phone";
export { PlayIcon } from "@phosphor-icons/react/Play";
export { PlusIcon } from "@phosphor-icons/react/Plus";
export { PrinterIcon } from "@phosphor-icons/react/Printer";
export { ProhibitIcon } from "@phosphor-icons/react/Prohibit";
export { PulseIcon } from "@phosphor-icons/react/Pulse";
export { QrCodeIcon } from "@phosphor-icons/react/QrCode";
export { QuestionIcon } from "@phosphor-icons/react/Question";
export { QuotesIcon } from "@phosphor-icons/react/Quotes";
export { ReceiptIcon } from "@phosphor-icons/react/Receipt";
export { RowsIcon } from "@phosphor-icons/react/Rows";
export { ScalesIcon } from "@phosphor-icons/react/Scales";
export { SealCheckIcon } from "@phosphor-icons/react/SealCheck";
export { ShieldCheckIcon } from "@phosphor-icons/react/ShieldCheck";
export { ShieldIcon } from "@phosphor-icons/react/Shield";
export { ShoppingCartIcon } from "@phosphor-icons/react/ShoppingCart";
export { SidebarSimpleIcon } from "@phosphor-icons/react/SidebarSimple";
export { SignInIcon } from "@phosphor-icons/react/SignIn";
export { SignOutIcon } from "@phosphor-icons/react/SignOut";
export { SirenIcon } from "@phosphor-icons/react/Siren";
export { SlidersHorizontalIcon } from "@phosphor-icons/react/SlidersHorizontal";
export { SmileyNervousIcon } from "@phosphor-icons/react/SmileyNervous";
export { SortAscendingIcon } from "@phosphor-icons/react/SortAscending";
export { SortDescendingIcon } from "@phosphor-icons/react/SortDescending";
export { SparkleIcon } from "@phosphor-icons/react/Sparkle";
export { SpinnerGapIcon } from "@phosphor-icons/react/SpinnerGap";
export { SquaresFourIcon } from "@phosphor-icons/react/SquaresFour";
export { StackIcon } from "@phosphor-icons/react/Stack";
export { StarIcon } from "@phosphor-icons/react/Star";
export { StorefrontIcon } from "@phosphor-icons/react/Storefront";
export { SubtractIcon } from "@phosphor-icons/react/Subtract";
export { SunIcon } from "@phosphor-icons/react/Sun";
export { TagIcon } from "@phosphor-icons/react/Tag";
export { TargetIcon } from "@phosphor-icons/react/Target";
export { TextAaIcon } from "@phosphor-icons/react/TextAa";
export { TiktokLogoIcon } from "@phosphor-icons/react/TiktokLogo";
export { TimerIcon } from "@phosphor-icons/react/Timer";
export { TranslateIcon } from "@phosphor-icons/react/Translate";
export { TrashIcon } from "@phosphor-icons/react/Trash";
export { TrayIcon } from "@phosphor-icons/react/Tray";
export { TreeStructureIcon } from "@phosphor-icons/react/TreeStructure";
export { TrendUpIcon } from "@phosphor-icons/react/TrendUp";
export { TruckIcon } from "@phosphor-icons/react/Truck";
export { UploadSimpleIcon } from "@phosphor-icons/react/UploadSimple";
export { UserCircleIcon } from "@phosphor-icons/react/UserCircle";
export { UserFocusIcon } from "@phosphor-icons/react/UserFocus";
export { UserIcon } from "@phosphor-icons/react/User";
export { UserSwitchIcon } from "@phosphor-icons/react/UserSwitch";
export { UsersIcon } from "@phosphor-icons/react/Users";
export { VirusIcon } from "@phosphor-icons/react/Virus";
export { WarningCircleIcon } from "@phosphor-icons/react/WarningCircle";
export { WarningIcon } from "@phosphor-icons/react/Warning";
export { WarningOctagonIcon } from "@phosphor-icons/react/WarningOctagon";
export { WhatsappLogoIcon } from "@phosphor-icons/react/WhatsappLogo";
export { WifiSlashIcon } from "@phosphor-icons/react/WifiSlash";
export { XIcon } from "@phosphor-icons/react/X";
export { YoutubeLogoIcon } from "@phosphor-icons/react/YoutubeLogo";
