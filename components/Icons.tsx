const p = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
export const Check = ({ size = 16 }: { size?: number }) => <svg {...p} width={size} height={size} style={{ verticalAlign: '-2px' }}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const Chevron = () => <svg {...p} width={18} height={18} strokeWidth={2.4}><path d="M15 5l-7 7 7 7" /></svg>;

const s = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
type P = { size?: number };
export const HeartIcon = ({ size = 24, filled = true }: P & { filled?: boolean }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? 0 : 2} strokeLinejoin="round"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5.5 6.2 5.5c2 0 3.3 1.1 4.1 2.4l1.7 2.4 1.7-2.4c.8-1.3 2.1-2.4 4.1-2.4 3.2 0 5 3.1 3.7 6.3C19.5 16.4 12 21 12 21z" /></svg>;
export const XIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size} strokeWidth={2.6}><path d="M6 6l12 12M18 6L6 18" /></svg>;
export const MsgIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>;
export const InfoIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>;
export const SlidersIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>;
export const CompassIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></svg>;
export const UserIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>;
export const PinIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size}><path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>;
export const BriefcaseIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></svg>;
export const CapIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size}><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2.5 9 2.5 12 0v-5" /></svg>;
export const RulerIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size}><path d="M12 3v18M8 6l4-3 4 3M8 18l4 3 4-3" /></svg>;
export const GlobeIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg>;
export const TargetIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>;
export const ShieldIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size} strokeWidth={2.4}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.500 12l2.500 2.500 4.500-5" /></svg>;
export const SunIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size}><circle cx="12" cy="12" r="4.5" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>;
export const MoonIcon = ({ size = 16 }: P) => <svg {...s} width={size} height={size}><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" /></svg>;
export const LockIcon = ({ size = 18 }: P) => <svg {...s} width={size} height={size}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
export const FlagIcon = ({ size = 18 }: P) => <svg {...s} width={size} height={size}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>;
export const SendIcon = ({ size = 20 }: P) => <svg {...s} width={size} height={size}><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" /></svg>;
export const ChevronDown = ({ size = 20 }: P) => <svg {...s} width={size} height={size} strokeWidth={2.4}><path d="M6 9l6 6 6-6" /></svg>;
export const ChevronLeft = ({ size = 22 }: P) => <svg {...s} width={size} height={size} strokeWidth={2.4}><path d="M15 5l-7 7 7 7" /></svg>;
export const SettingsIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;
export const ChevronRight = ({ size = 22 }: P) => <svg {...s} width={size} height={size} strokeWidth={2.4}><path d="M9 5l7 7-7 7" /></svg>;

export function CrownIcon({ size = 16 }: { size?: number }) {
  return (<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z" /></svg>);
}
export const UndoIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>;
export const LogoutIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>;
export const BoltIcon = ({ size = 18 }: P) => <svg {...s} width={size} height={size}><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>;
export const MicIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>;
export const ImageIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-5 4 4 3-3 4 4" /></svg>;
export const PlayIcon = ({ size = 20 }: P) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>;
export const PauseIcon = ({ size = 20 }: P) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.2" /><rect x="13.5" y="5" width="4.5" height="14" rx="1.2" /></svg>;

export const CalendarIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>;
export const PhoneIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><path d="M5 4h3.5l1.5 4-2 1.5a12 12 0 0 0 6.5 6.5l1.5-2 4 1.5V19a2 2 0 0 1-2.2 2A16 16 0 0 1 3 5.2 2 2 0 0 1 5 4z" /></svg>;

export const YoutubeIcon = ({ size = 20 }: P) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor"><path d="M22 12c0-2.6-.2-4.1-.5-4.8a3 3 0 0 0-2.1-2.1C17.8 4.8 12 4.8 12 4.8s-5.8 0-7.4.3A3 3 0 0 0 2.5 7.2C2.2 7.9 2 9.4 2 12s.2 4.1.5 4.8a3 3 0 0 0 2.1 2.1c1.6.3 7.4.3 7.4.3s5.8 0 7.4-.3a3 3 0 0 0 2.1-2.1c.3-.7.5-2.2.5-4.8zM9.8 15.3V8.7L15.8 12z" /></svg>;
export const FacebookIcon = ({ size = 20 }: P) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor"><path d="M14 9.5h2.5V6.3c-.4-.1-1.9-.2-2.9-.2-2.6 0-4.1 1.6-4.1 4.5v2.6H7v3.5h2.5V22h3.4v-5.3h2.6l.4-3.5h-3V11c0-1 .3-1.5 1.1-1.5z" /></svg>;
export const InstagramIcon = ({ size = 20 }: P) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" /></svg>;
export const TiktokIcon =({ size = 20 }: P) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor"><path d="M16.5 2h-3v13.4a2.6 2.6 0 1 1-2-2.5V9.7a5.6 5.6 0 1 0 5 5.6V9.3a7.7 7.7 0 0 0 4.4 1.4v-3a4.7 4.7 0 0 1-4.4-4.2z" /></svg>;
export const LinkedinIcon = ({ size = 20 }: P) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor"><path d="M6.94 8.5H3.56V20h3.38V8.5zM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92zM20.44 20h-3.37v-5.6c0-1.34-.03-3.06-1.87-3.06-1.87 0-2.16 1.46-2.16 2.96V20H9.67V8.5h3.24v1.57h.05c.45-.85 1.56-1.75 3.21-1.75 3.43 0 4.27 2.26 4.27 5.19V20z" /></svg>;
export const SnapchatIcon = ({ size = 20 }: P) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor"><path d="M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.111.3-.024.57-.15.81-.274.345-.17.677-.338 1.05-.338.1 0 .195.015.285.03.345.074.6.258.75.524.27.48.03 1.065-.21 1.425-.36.525-.945.9-1.23 1.065-.015.015-.03.045-.03.06.03.135.255.855.78 1.59.48.66 1.02 1.14 1.59 1.41.135.075.27.15.405.21.165.06.33.105.495.135.075 0 .135.075.135.15 0 .03-.015.06-.03.09-.18.33-.75.57-1.71.75-.045.015-.09.06-.105.12-.03.135-.06.3-.105.48-.015.06-.06.105-.135.105h-.015c-.12 0-.3-.03-.57-.06-.3-.045-.66-.105-1.08-.105-.24 0-.495.015-.75.06-.495.083-.914.362-1.294.61-.494.323-.922.6-1.606.6-.03 0-.06-.015-.09-.015h-.06c-.684 0-1.097-.27-1.59-.6-.384-.248-.8-.527-1.295-.61-.255-.045-.51-.06-.75-.06-.435 0-.795.06-1.08.105-.24.03-.42.06-.54.06h-.015c-.075 0-.12-.045-.135-.12-.045-.18-.075-.345-.105-.48-.015-.06-.045-.09-.105-.12-.96-.18-1.53-.42-1.71-.75-.015-.03-.015-.06-.015-.09 0-.075.06-.135.135-.15.165-.03.33-.075.495-.135.135-.06.27-.135.405-.21.57-.27 1.11-.75 1.59-1.41.525-.735.75-1.455.78-1.59 0-.015-.015-.045-.03-.06-.285-.165-.87-.54-1.23-1.065-.24-.36-.48-.945-.21-1.425.15-.266.405-.45.75-.524.09-.015.185-.03.285-.03.374 0 .704.168 1.048.337.24.125.532.25.832.274.198-.02.326-.066.4-.111-.007-.165-.018-.33-.03-.51l-.002-.06c-.105-1.628-.231-3.654.298-4.847C7.86 1.07 11.216.793 12.207.793z" /></svg>;
export const CardIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h4" /></svg>;
export const EditIcon = ({ size = 20 }: P) => <svg {...s} width={size} height={size}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>;
export const TrashIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><path d="M4 7h16M9 7V4h6v3M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M10 11v6M14 11v6" /></svg>;
export const VolumeIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><path d="M11 5L6 9H3v6h3l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>;
export const VolumeOffIcon = ({ size = 22 }: P) => <svg {...s} width={size} height={size}><path d="M11 5L6 9H3v6h3l5 4V5zM22 9l-6 6M16 9l6 6" /></svg>;
export const SparklesIcon = ({ size = 26 }: P) => <svg {...s} width={size} height={size}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15zM5 15l.7 1.8L7.5 17.5l-1.8.7L5 20l-.7-1.8L2.5 17.5l1.8-.7L5 15z" /></svg>;
export const GiftIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" /></svg>;
/** Plus : ajouter des crédits (recharge). */
export const PlusIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M12 5v14M5 12h14" /></svg>;
/** Flèche vers le haut : retrait (l'argent sort du portefeuille). */
export const ArrowUpIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M12 19V5M5 12l7-7 7 7" /></svg>;
/** Partager : une flèche sort d'un cadre (partage natif, iOS comme Android). */
export const ShareIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>;
/** Cigarette : tabac (fiche). */
export const SmokeIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M3 15h13v4H3zM18 15v4M21 9c0-1.5-1-2.5-1-4M17 9c0-1.5-1-2.5-1-4" /></svg>;
/** Verre à pied : alcool (fiche). */
export const GlassIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M8 3h8l-.6 6a3.4 3.4 0 0 1-6.8 0zM12 12.5V21M8.5 21h7" /></svg>;
/** Flèche vers le bas : argent qui entre (gain, recharge confirmée). */
export const ArrowDownIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M12 5v14M5 12l7 7 7-7" /></svg>;
/** Mégaphone : programme ambassadeur. */
export const MegaphoneIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10" /></svg>;
/** Cloche : centre de notifications de Messages. */
export const BellIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" /></svg>;
export const WalletIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5M18 12a2 2 0 0 0 0 4h4v-4z" /></svg>;
export const EyeIcon = ({ size = 24 }: P) => <svg {...s} width={size} height={size}><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
/** Fleur à cinq pétales : le « like » social du Fil (le cœur reste réservé au like dating). Pleine quand la fleur est envoyée. */
const FLEUR = 'M12 16.5A4.5 4.5 0 1 1 7.72 13.39A4.5 4.5 0 1 1 9.36 8.36A4.5 4.5 0 1 1 14.64 8.36A4.5 4.5 0 1 1 16.28 13.39A4.5 4.5 0 1 1 12 16.5';
export const FlowerIcon = ({ size = 24, filled = false }: P & { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? 0 : 2} strokeLinecap="round" strokeLinejoin="round">
    <path d={FLEUR} />
    <circle cx="12" cy="12" r={filled ? 2.3 : 3} fill={filled ? '#FFF1C9' : 'none'} stroke={filled ? 'none' : 'currentColor'} />
  </svg>
);

export const SoundIcon = ({ size = 20 }: P) => <svg {...s} width={size} height={size}><path d="M4 9.4h3.1L11.6 5.6v12.8L7.1 14.6H4z" /><path d="M15.4 9.4a3.7 3.7 0 0 1 0 5.2M18.2 6.6a7.6 7.6 0 0 1 0 10.8" /></svg>;
export const MuteIcon = ({ size = 20 }: P) => <svg {...s} width={size} height={size}><path d="M4 9.4h3.1L11.6 5.6v12.8L7.1 14.6H4z" /><path d="M15.6 9.8l4.6 4.6M20.2 9.8l-4.6 4.6" /></svg>;
