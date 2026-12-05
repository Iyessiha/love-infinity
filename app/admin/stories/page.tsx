import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { dateHeure, requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

const TEXTES_M: Record<string, string> = {
  ok: 'Story supprimée.', erreur: 'Action impossible.', masque: 'Contenu masqué : plus visible par personne, signalements classés.', affiche: 'Contenu réaffiché.',
};

async function retirer(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id'));
  const db = supabaseAdmin();
  const { data: s } = await db.from('stories').select('path,kind').eq('id', id).maybeSingle();
  const { error } = await db.from('stories').delete().eq('id', id);
  if (!error && s?.path) await db.storage.from(s.kind === 'video' ? 'clips' : 'photos').remove([s.path]).catch(() => undefined);
  revalidatePath('/admin/stories');
  redirect(`/admin/stories?m=${error ? 'erreur' : 'ok'}`);
}

/** Masque (ou réaffiche) une story/publication sans la supprimer : elle disparaît du Fil et de l'auteur, et les signalements la concernant sont classés. */
async function masquer(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id'));
  const cacher = formData.get('action') === 'masquer';
  const { data: s } = await supabaseAdmin().from('stories').select('destination').eq('id', id).maybeSingle();
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('admin_masquer_contenu', { p_cible_type: s?.destination === 'fil' ? 'post' : 'story', p_id: id, p_masque: cacher });
  revalidatePath('/admin/stories');
  redirect(`/admin/stories?m=${error ? 'erreur' : cacher ? 'masque' : 'affiche'}`);
}

export default async function StoriesAdmin({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  await requireAdmin();
  const db = supabaseAdmin();
  const { data: stories } = await db.from('stories').select('id,user_id,path,kind,texte,created_at,expires_at,masque,destination').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(60);
  const liste = stories ?? [];
  const ids = [...new Set(liste.map((s) => s.user_id))];
  const { data: profils } = ids.length ? await db.from('profiles').select('id,prenom').in('id', ids) : { data: [] as { id: string; prenom: string | null }[] };
  const nom = new Map((profils ?? []).map((p) => [p.id, p.prenom ?? 'Membre']));
  const signer = async (bucket: string, video: boolean) => {
    const ch = liste.filter((s) => s.path && (s.kind === 'video') === video).map((s) => s.path as string);
    return ch.length ? (await db.storage.from(bucket).createSignedUrls(ch, 600)).data ?? [] : [];
  };
  const signees = [...(await signer('photos', false)), ...(await signer('clips', true))];
  const url = (p: string | null) => signees.find((x) => x.path === p)?.signedUrl ?? undefined;

  return (
    <>
      <header>
        <h1>Stories en cours ({liste.length})</h1>
        <p className="lede">Les stories durent 24 h. Retire celles qui sont inappropriées ; pense à suspendre le membre depuis sa fiche si besoin.</p>
      </header>
      {m && <div className={m === 'erreur' ? 'adm-alert' : 'adm-ok'} role="status">{TEXTES_M[m] ?? ''}</div>}
      {liste.length === 0 && <div className="adm-card"><p className="adm-empty">Aucune story active.</p></div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 12 }}>
        {liste.map((s) => (
          <section key={s.id} className="adm-card" style={{ padding: 10, gap: 8 }}>
            {s.kind === 'video' && url(s.path) ? <video src={url(s.path)} controls style={{ width: '100%', borderRadius: 10, aspectRatio: '9/16', objectFit: 'cover' }} />
              : s.kind === 'texte' ? <div style={{ aspectRatio: '9/16', borderRadius: 10, background: '#4A0E2E', color: '#fff', padding: 12, overflow: 'hidden', overflowWrap: 'anywhere' }}>{s.texte}</div>
              : url(s.path) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={url(s.path)} alt="" style={{ width: '100%', aspectRatio: '9/16', objectFit: 'cover', borderRadius: 10 }} /> : null}
            <div>
              <Link href={`/admin/membres/${s.user_id}`}><b>{nom.get(s.user_id)}</b></Link>
              <div className="muted" style={{ fontSize: 12 }}>{s.destination === 'fil' ? 'Publication (7 j)' : 'Story (24 h)'} · {dateHeure(s.created_at)}</div>
              {s.masque && <span className="adm-pill bad">Masquée</span>}
            </div>
            <form action={masquer} className="adm-row">
              <input type="hidden" name="id" value={s.id} />
              <button className="adm-btn ghost sm" name="action" value={s.masque ? 'afficher' : 'masquer'} type="submit">{s.masque ? 'Réafficher' : 'Masquer'}</button>
            </form>
            <form action={retirer}><input type="hidden" name="id" value={s.id} /><button className="adm-btn danger sm" type="submit">Supprimer</button></form>
          </section>
        ))}
      </div>
    </>
  );
}
