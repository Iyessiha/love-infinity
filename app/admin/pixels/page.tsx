import { redirect } from 'next/navigation';
import { revalidateTag, revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/admin';
import { NB_CODES, type CodePerso } from '@/lib/pixels';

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

  const codes: CodePerso[] = [];
  for (let i = 0; i < NB_CODES; i++) {
    const code = String(fd.get(`codes_code_${i}`) ?? '').trim();
    if (!code) continue;
    codes.push({
      nom: String(fd.get(`codes_nom_${i}`) ?? '').trim() || `Code ${i + 1}`,
      code,
      actif: fd.get(`codes_actif_${i}`) === 'on',
    });
  }

  const { error } = await supabaseAdmin()
    .from('config_pixels')
    .update({
      meta_pixel_id: vide(fd.get('meta')),
      tiktok_pixel_id: vide(fd.get('tiktok')),
      google_tag_id: vide(fd.get('google')),
      snapchat_pixel_id: vide(fd.get('snapchat')),
      pinterest_tag_id: vide(fd.get('pinterest')),
      linkedin_partner_id: vide(fd.get('linkedin')),
      x_pixel_id: vide(fd.get('x')),
      microsoft_uet_id: vide(fd.get('microsoft')),
      codes_personnalises: codes,
      maj_le: new Date().toISOString(),
    })
    .eq('id', 1);
  revalidateTag('pixels');
  revalidatePath('/', 'layout');
  fin(error ? 'erreur' : 'maj');
}

const champ = { width: '100%' } as const;

export default async function PagePixels({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  await requireAdmin();
  const { data } = await supabaseAdmin()
    .from('config_pixels')
    .select('meta_pixel_id, tiktok_pixel_id, google_tag_id, snapchat_pixel_id, pinterest_tag_id, linkedin_partner_id, x_pixel_id, microsoft_uet_id, codes_personnalises, maj_le')
    .eq('id', 1)
    .maybeSingle();

  const codes = (Array.isArray(data?.codes_personnalises) ? data?.codes_personnalises : []) as CodePerso[];
  const emplacements = Array.from({ length: NB_CODES }, (_, i) => codes[i] ?? null);

  const pixels: { id: string; label: string; aide: string; placeholder: string; valeur: string | null | undefined }[] = [
    { id: 'meta', label: 'Meta Pixel', aide: '(Facebook / Instagram Ads)', placeholder: 'ex. 1234567890123456', valeur: data?.meta_pixel_id },
    { id: 'tiktok', label: 'TikTok Pixel', aide: '', placeholder: 'ex. CXXXXXXXXXXXXXXXXXXX', valeur: data?.tiktok_pixel_id },
    { id: 'google', label: 'Google Ads / Analytics (gtag)', aide: '', placeholder: 'ex. G-XXXXXXXXXX ou AW-XXXXXXXXX', valeur: data?.google_tag_id },
    { id: 'snapchat', label: 'Snapchat Pixel', aide: '(Snapchat Ads)', placeholder: 'ex. 12345678-abcd-1234-abcd-1234567890ab', valeur: data?.snapchat_pixel_id },
    { id: 'pinterest', label: 'Pinterest Tag', aide: '(Pinterest Ads)', placeholder: 'ex. 2612345678901', valeur: data?.pinterest_tag_id },
    { id: 'linkedin', label: 'LinkedIn Insight Tag', aide: '(Partner ID, LinkedIn Ads)', placeholder: 'ex. 1234567', valeur: data?.linkedin_partner_id },
    { id: 'x', label: 'X (Twitter) Pixel', aide: '(X Ads)', placeholder: 'ex. o1abc2d', valeur: data?.x_pixel_id },
    { id: 'microsoft', label: 'Microsoft Advertising (UET)', aide: '(Bing Ads)', placeholder: 'ex. 12345678', valeur: data?.microsoft_uet_id },
  ];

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

      <form action={majPixels} style={{ display: 'grid', gap: 24, maxWidth: 860 }}>
        <section className="adm-card" aria-labelledby="h-pixels">
          <h2 id="h-pixels">Identifiants de suivi</h2>
          <div style={{ display: 'grid', gap: 16 }}>
            {pixels.map((p) => (
              <div key={p.id}>
                <label htmlFor={p.id} style={{ display: 'block', marginBottom: 4 }}><b>{p.label}</b> {p.aide}</label>
                <input id={p.id} className="adm-input" name={p.id} placeholder={p.placeholder} defaultValue={p.valeur ?? ''} style={champ} />
              </div>
            ))}
          </div>
        </section>

        <section className="adm-card" aria-labelledby="h-codes">
          <h2 id="h-codes">Codes personnalisés</h2>
          <p className="note">
            Jusqu&apos;à {NB_CODES} codes (autre pixel, outil de suivi, GTM…). Colle le code tel quel, avec ou sans balises
            <code> &lt;script&gt; </code>. Décoche « Actif » pour le désactiver sans le supprimer. Un emplacement vide est ignoré.
            Ces codes s&apos;exécutent sur tout le site : ne colle que du code venant d&apos;une source de confiance.
          </p>
          <div style={{ display: 'grid', gap: 24, marginTop: 16 }}>
            {emplacements.map((c, i) => (
              <div key={i} style={{ display: 'grid', gap: 8, paddingBottom: 16, borderBottom: '1px solid var(--bord, #E7DCD2)' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label htmlFor={`codes_nom_${i}`} style={{ minWidth: 80 }}><b>Code {i + 1}</b></label>
                  <input id={`codes_nom_${i}`} className="adm-input" name={`codes_nom_${i}`} placeholder="Nom (ex. GTM, Hotjar)" defaultValue={c?.nom ?? ''} style={{ flex: 1, minWidth: 200 }} />
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input type="checkbox" name={`codes_actif_${i}`} defaultChecked={c ? c.actif : true} /> Actif
                  </label>
                </div>
                <textarea
                  id={`codes_code_${i}`}
                  aria-label={`Code ${i + 1}`}
                  className="adm-input"
                  name={`codes_code_${i}`}
                  rows={c ? 10 : 4}
                  placeholder={'<script>…</script> ou code JavaScript seul'}
                  defaultValue={c?.code ?? ''}
                  style={{ width: '100%', minHeight: c ? 200 : 96, fontFamily: 'monospace', fontSize: 13, lineHeight: 1.5, resize: 'vertical' }}
                />
              </div>
            ))}
          </div>
        </section>

        <button className="adm-btn" type="submit">Enregistrer</button>
      </form>
    </>
  );
}
