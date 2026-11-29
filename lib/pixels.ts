import { unstable_cache } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';

export type ConfigPixels = {
  metaPixelId: string | null;
  tiktokPixelId: string | null;
  googleTagId: string | null;
  scriptPersonnalise: string | null;
};
const VIDE: ConfigPixels = { metaPixelId: null, tiktokPixelId: null, googleTagId: null, scriptPersonnalise: null };

/** Identifiants de suivi publicitaire (lecture en base, source unique). */
async function lire(): Promise<ConfigPixels> {
  try {
    const { data } = await supabaseAdmin()
      .from('config_pixels')
      .select('meta_pixel_id, tiktok_pixel_id, google_tag_id, script_personnalise')
      .eq('id', 1)
      .maybeSingle();
    if (!data) return VIDE;
    return {
      metaPixelId: data.meta_pixel_id,
      tiktokPixelId: data.tiktok_pixel_id,
      googleTagId: data.google_tag_id,
      scriptPersonnalise: data.script_personnalise,
    };
  } catch { return VIDE; }
}

/** Mis en cache 5 min (et invalidé à chaque enregistrement dans l'admin) : les pages publiques restent statiques. */
export const lirePixels = unstable_cache(lire, ['config-pixels'], { revalidate: 300, tags: ['pixels'] });
