import { unstable_cache } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';

/** Un code personnalisé collé dans l'admin (HTML avec ou sans balises <script>). */
export type CodePerso = { nom: string; code: string; actif: boolean };

export type ConfigPixels = {
  metaPixelId: string | null;
  tiktokPixelId: string | null;
  googleTagId: string | null;
  snapchatPixelId: string | null;
  pinterestTagId: string | null;
  linkedinPartnerId: string | null;
  xPixelId: string | null;
  microsoftUetId: string | null;
  codesPersonnalises: CodePerso[];
};

const VIDE: ConfigPixels = {
  metaPixelId: null, tiktokPixelId: null, googleTagId: null,
  snapchatPixelId: null, pinterestTagId: null, linkedinPartnerId: null, xPixelId: null, microsoftUetId: null,
  codesPersonnalises: [],
};

/** Nombre d'emplacements de code personnalisé proposés dans l'admin. */
export const NB_CODES = 6;

/** Identifiants de suivi publicitaire (lecture en base, source unique). */
async function lire(): Promise<ConfigPixels> {
  try {
    const { data } = await supabaseAdmin()
      .from('config_pixels')
      .select('meta_pixel_id, tiktok_pixel_id, google_tag_id, snapchat_pixel_id, pinterest_tag_id, linkedin_partner_id, x_pixel_id, microsoft_uet_id, codes_personnalises')
      .eq('id', 1)
      .maybeSingle();
    if (!data) return VIDE;
    const codes = Array.isArray(data.codes_personnalises) ? (data.codes_personnalises as CodePerso[]) : [];
    return {
      metaPixelId: data.meta_pixel_id,
      tiktokPixelId: data.tiktok_pixel_id,
      googleTagId: data.google_tag_id,
      snapchatPixelId: data.snapchat_pixel_id,
      pinterestTagId: data.pinterest_tag_id,
      linkedinPartnerId: data.linkedin_partner_id,
      xPixelId: data.x_pixel_id,
      microsoftUetId: data.microsoft_uet_id,
      codesPersonnalises: codes.filter((c) => c && c.actif && c.code?.trim()),
    };
  } catch { return VIDE; }
}

/** Mis en cache 5 min (et invalidé à chaque enregistrement dans l'admin) : les pages publiques restent statiques. */
export const lirePixels = unstable_cache(lire, ['config-pixels'], { revalidate: 300, tags: ['pixels'] });
