import { THEMES_MOTIF } from '@/lib/dict';

/** Thème réellement affiché pour un profil : seulement s'il est Premium actif et a choisi autre chose que « classique ». */
export function themeEffectif(c: { theme?: string; premium?: boolean }): string | null {
  return c.premium && c.theme && c.theme !== 'classique' ? c.theme : null;
}
export const aMotif = (th: string | null) => Boolean(th && (THEMES_MOTIF as readonly string[]).includes(th));
