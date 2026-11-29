import { redirect } from 'next/navigation';
import { revalidateTag, revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/admin';

const MESSAGES: Record<string, string> = {
  maj: 'Pixels enregistrés.',
  erreur: 'Action impossible : vérifie les valeurs saisies.',
};
const fin = (m: string) => redirect(`/admin/pixels?m=${m}`);
const vide = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  return s.length ? s : null;
};

async function majPixels(fd: FormData) {
  'use server';
  await requireAdmin();
  const { error } = await supabaseAdmin()
    .from('config_pixels')
    .update({
      meta_pixel_id: vide(fd.get('meta')),
      tiktok_pixel_id: vide(fd.get('tiktok')),
      google_tag_id: vide(fd.get('google')),
      script_personnalise: vide(fd.get('script')),
      maj_le: new Date().toISOString(),
    })
    .eq('id', 1);
  revalidateTag('pixels');
  revalidatePath('/', 'layout');
  fin(error ? 'erreur' : 'maj');
}

export default async function PagePixels({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  await requireAdmin();
  const { data } = await supabaseAdmin()
    .from('config_pixels')
    .select('meta_pixel_id, tiktok_pixel_id, google_tag_id, script_personnalise, maj_le')
    .eq('id', 1)
    .maybeSingle();

  return (
    <>
      <header>
        <h1>Pixels &amp; suivi</h1>
        <p className="lede">
          Ces identifiants sont injectés automatiquement sur toutes les pages du site (accueil, inscription, espace membre) pour suivre
          les conversions de tes campagnes publicitaires. Laisse un champ vide pour désactiver ce pixel.
        </p>
      </header>
      {m && MESSAGES[m] && <div className={m === 'erreur' ? 'adm-alert' : 'adm-ok'} role="status">{MESSAGES[m]}</div>}

      <section className="adm-card" aria-labelledby="h-pixels">
        <h2 id="h-pixels">Identifiants de suivi</h2>
        <form action={majPixels} style={{ display: 'grid', gap: 16, maxWidth: 860 }}>
          <div>
            <label htmlFor="meta" style={{ display: 'block', marginBottom: 4 }}><b>Meta Pixel</b> (Facebook / Instagram Ads)</label>
            <input id="meta" className="adm-input" name="meta" placeholder="ex. 1234567890123456" defaultValue={data?.meta_pixel_id ?? ''} style={{ width: '100%' }} />
          </div>
          <div>
            <label htmlFor="tiktok" style={{ display: 'block', marginBottom: 4 }}><b>TikTok Pixel</b></label>
            <input id="tiktok" className="adm-input" name="tiktok" placeholder="ex. CXXXXXXXXXXXXXXXXXXX" defaultValue={data?.tiktok_pixel_id ?? ''} style={{ width: '100%' }} />
          </div>
          <div>
            <label htmlFor="google" style={{ display: 'block', marginBottom: 4 }}><b>Google Ads / Analytics (gtag)</b></label>
            <input id="google" className="adm-input" name="google" placeholder="ex. G-XXXXXXXXXX ou AW-XXXXXXXXX" defaultValue={data?.google_tag_id ?? ''} style={{ width: '100%' }} />
          </div>
          <div>
            <label htmlFor="script" style={{ display: 'block', marginBottom: 4 }}><b>Script personnalisé</b> (autre pixel ou code de suivi)</label>
            <textarea id="script" className="adm-input" name="script" rows={18} placeholder="Code JavaScript à insérer tel quel sur chaque page (sans balise <script>)" defaultValue={data?.script_personnalise ?? ''} style={{ width: '100%', minHeight: 320, fontFamily: 'monospace', fontSize: 13, resize: 'vertical', lineHeight: 1.5 }} />
            <p className="note">Ce champ s'exécute sur tout le site tel quel : ne colle que du code venant d'une source de confiance (la plateforme publicitaire elle-même).</p>
          </div>
          <button className="adm-btn" type="submit">Enregistrer</button>
        </form>
      </section>
    </>
  );
}
