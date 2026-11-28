import { THEMES_MOTIF } from '@/lib/dict';

/** Thème réellement affiché pour un profil : seulement s'il est Premium actif et a choisi autre chose que « classique ». */
export function themeEffectif(c: { theme?: string; premium?: boolean }): string | null {
  return c.premium && c.theme && c.theme !== 'classique' ? c.theme : null;
}
export const aMotif = (th: string | null) => Boolean(th && (THEMES_MOTIF as readonly string[]).includes(th));

/** Thème à appliquer en fond des pages « Moi » : seulement pour un Premium actif ayant choisi autre chose que « classique ». */
export function themeFond(theme: string | null | undefined, premium: boolean): string | undefined {
  return premium && theme && theme !== 'classique' ? theme : undefined;
}

/** Thème de fond du membre connecté (Premium actif uniquement), pour les pages de l'application. */
export async function monThemeFond(supabase: import('@supabase/supabase-js').SupabaseClient, userId: string): Promise<string | undefined> {
  const [{ data: p }, { data: abo }] = await Promise.all([
    supabase.from('profiles').select('theme').eq('id', userId).maybeSingle(),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', userId).maybeSingle(),
  ]);
  return themeFond(p?.theme, Boolean(abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date()));
}
