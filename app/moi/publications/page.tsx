import Link from 'next/link';
import { requireComplet } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { urlsPhotos } from '@/lib/photos';
import { getT } from '@/lib/lang';
import { MemberNav } from '@/components/MemberNav';
import { MesPublications, type Publication } from '@/components/MesPublications';
import { ChevronLeft, ImageIcon } from '@/components/Icons';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

type StoryRow = { id: string; path: string | null; kind: string; texte: string | null; fond: number | null; legende: string | null; destination: string; created_at: string; expires_at: string };
type InterRow = { post_id: string; likes: number; commentaires: number };
type CadeauRow = { cible_id: string; cadeau_id: string; de_prenom: string; icone: string; nom: string };
type VueRow = { nb: number; viewer_id: string | null; prenom: string | null };

/**
 * Mes publications actives : stories (24 h) et posts du Fil (7 j), avec vues, fleurs, commentaires et cadeaux reçus.
 * Lecture seule côté serveur, via les RPC du Fil et la RLS propriétaire ; la suppression se fait côté client.
 */
export default async function PagePublications() {
  const { supabase, user } = await requireComplet();
  const t = await getT();
  const adm = supabaseAdmin();

  const { data: lignes } = await supabase
    .from('stories')
    .select('id,path,kind,texte,fond,legende,destination,created_at,expires_at')
    .eq('user_id', user.id)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });
  const posts = (lignes ?? []) as StoryRow[];
  const ids = posts.map((p) => p.id);

  const cheminsPhotos = posts.filter((p) => p.kind === 'photo' && p.path).map((p) => p.path as string);
  const cheminsClips = posts.filter((p) => p.kind === 'video' && p.path).map((p) => p.path as string);
  const [urls, clips, interRes, cadeauxRes, mouvements, vues] = await Promise.all([
    urlsPhotos(adm, cheminsPhotos),
    cheminsClips.length ? adm.storage.from('clips').createSignedUrls(cheminsClips, 3600) : Promise.resolve({ data: [] as { path: string; signedUrl: string }[] }),
    ids.length ? supabase.rpc('post_interactions', { p_posts: ids }) : Promise.resolve({ data: [] as unknown as InterRow[] }),
    ids.length ? supabase.rpc('cadeaux_publications', { p_posts: ids }) : Promise.resolve({ data: [] as unknown as CadeauRow[] }),
    // Montants nets reçus par cadeau (RLS propriétaire) : servent au total FCFA de chaque publication.
    supabase.from('portefeuille_mouvements').select('cadeau_id,montant_xof').eq('user_id', user.id).eq('type', 'cadeau_recu'),
    Promise.all(ids.map((id) => supabase.rpc('vues_story', { p_story: id }).then(({ data }) => {
      const l = (data ?? []) as VueRow[];
      return { id, nb: Number(l[0]?.nb ?? 0), noms: l.filter((x) => x.viewer_id).map((x) => ({ id: x.viewer_id as string, prenom: x.prenom ?? '' })) };
    }))),
  ]);

  const urlClips = new Map((clips.data ?? []).map((c) => [c.path, c.signedUrl] as const));
  const inter = (interRes.data ?? []) as unknown as InterRow[];
  const cadeaux = (cadeauxRes.data ?? []) as unknown as CadeauRow[];
  const interMap = new Map<string, InterRow>();
  for (const r of inter) interMap.set(r.post_id, r);
  const netParCadeau = new Map<string, number>();
  for (const m of (mouvements.data ?? []) as { cadeau_id: string | null; montant_xof: number }[]) if (m.cadeau_id) netParCadeau.set(m.cadeau_id, m.montant_xof);
  const cadeauxParPost = new Map<string, Publication['cadeaux']>();
  for (const c of cadeaux) {
    const l = cadeauxParPost.get(c.cible_id) ?? [];
    l.push({ id: c.cadeau_id, nom: c.nom, icone: c.icone, de: c.de_prenom, xof: netParCadeau.get(c.cadeau_id) ?? 0 });
    cadeauxParPost.set(c.cible_id, l);
  }
  const vuesMap = new Map(vues.map((v) => [v.id, v]));

  const items: Publication[] = posts.map((p) => {
    const v = vuesMap.get(p.id);
    return {
      id: p.id,
      kind: p.kind === 'video' ? 'video' : p.kind === 'texte' ? 'texte' : 'photo',
      path: p.path,
      url: (p.kind === 'video' ? urlClips.get(p.path ?? '') : urls.get(p.path ?? '')) ?? undefined,
      texte: p.texte,
      fond: p.fond,
      legende: p.legende,
      destination: p.destination === 'fil' ? 'fil' : 'story',
      creeLe: p.created_at,
      expireLe: p.expires_at,
      vues: v?.nb ?? 0,
      vuesNoms: v?.noms ?? [],
      fleurs: interMap.get(p.id)?.likes ?? 0,
      commentaires: interMap.get(p.id)?.commentaires ?? 0,
      cadeaux: cadeauxParPost.get(p.id) ?? [],
    };
  });

  return (
    <>
      <main className="mb">
        <header className="mb-top">
          <Link className="mb-ico" href="/moi" aria-label={t('c.back')}><ChevronLeft /></Link>
          <h1><ImageIcon size={22} /> {t('pub.title')}</h1>
        </header>
        <MesPublications items={items} />
      </main>
      <MemberNav actif="moi" />
    </>
  );
}
