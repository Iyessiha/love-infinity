import { redirect } from 'next/navigation';
import { requireComplet } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { chargerStories } from '@/lib/stories';
import { urlsPhotos } from '@/lib/photos';
import { MemberNav } from '@/components/MemberNav';
import { Tutoriel } from '@/components/Tutoriel';
import { Fil, type ItemFil, type Annonce } from '@/components/Fil';
import '@/app/membre.css';
import { codeParrainDe } from '@/lib/parrainage';

export const dynamic = 'force-dynamic';

function calculerAge(birthDate: string | null | undefined): number | null {
  if (!birthDate) return null;
  const d = new Date(birthDate);
  if (Number.isNaN(d.getTime())) return null;
  const auj = new Date();
  let age = auj.getUTCFullYear() - d.getUTCFullYear();
  const m = auj.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && auj.getUTCDate() < d.getUTCDate())) age -= 1;
  return age >= 18 && age <= 100 ? age : null;
}

export default async function PageFil({ searchParams }: { searchParams: Promise<{ u?: string; p?: string }> }) {
  // `u` : ouvre sur la première publication d'un auteur (anneau de story) ; `p` : sur une publication précise (« Mes publications »).
  const { u, p } = await searchParams;
  const { supabase, user, profil } = await requireComplet();
  if (profil?.account_status !== 'active') redirect('/decouvrir');
  const adm = supabaseAdmin();
  const [groupes, { data: moi }, premium, { data: portefeuille }] = await Promise.all([
    chargerStories(supabase),
    supabase.from('profiles').select('pays,ville,verification_level').eq('id', user.id).maybeSingle(),
    adm.rpc('est_premium', { p_user: user.id }),
    // Solde (RLS propriétaire) rappelé dans le sélecteur de cadeaux ; absent tant qu'aucun mouvement.
    supabase.from('portefeuilles').select('solde_xof').eq('user_id', user.id).maybeSingle(),
  ]);
  const ids = groupes.map((g) => g.user_id);
  type AuteurRow = { id: string; verification_level: number; ville: string | null; pays: string | null; birth_date: string | null; created_at: string };
  type PhotoRow = { user_id: string; path: string; position: number };

  const [{ data: auteurs }, { data: photosAuteurs }, { data: pubs }] = await Promise.all([
    ids.length ? adm.from('profiles').select('id,verification_level,ville,pays,birth_date,created_at').in('id', ids) : Promise.resolve({ data: [] as AuteurRow[] }),
    ids.length ? adm.from('profile_photos').select('user_id,path,position').in('user_id', ids).order('position', { ascending: true }) : Promise.resolve({ data: [] as PhotoRow[] }),
    premium.data ? Promise.resolve({ data: [] }) : supabase.rpc('annonces_actives', { p_pays: moi?.pays ?? '' }),
  ]);

  const premierChemin = new Map<string, string>();
  for (const ph of (photosAuteurs ?? []) as PhotoRow[]) {
    if (!premierChemin.has(ph.user_id) && ph.path) premierChemin.set(ph.user_id, ph.path);
  }
  const avatarsSignes = premierChemin.size ? await urlsPhotos(adm, Array.from(premierChemin.values())) : new Map<string, string>();

  const metaAuteur = new Map<string, AuteurRow>();
  for (const a of (auteurs ?? []) as AuteurRow[]) metaAuteur.set(a.id, a);

  const items: ItemFil[] = groupes
    .filter((g) => g.est_moi || (metaAuteur.get(g.user_id)?.verification_level ?? 0) >= 2)
    .flatMap((g) => {
      const m = metaAuteur.get(g.user_id);
      const ch = premierChemin.get(g.user_id);
      const avatar = ch ? avatarsSignes.get(ch) ?? null : null;
      const age = calculerAge(m?.birth_date);
      return g.items.map((it) => ({
        ...it,
        user_id: g.user_id,
        prenom: g.prenom,
        est_moi: g.est_moi,
        niveau: m?.verification_level ?? 0,
        ville: m?.ville ?? null,
        pays: m?.pays ?? null,
        age,
        avatar,
        // Date d'inscription de l'auteur : sert à l'onglet « Nouveautés » (membres inscrits depuis moins de 14 jours).
        inscrit_le: m?.created_at ?? null,
      }));
    })
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));

  // Interactions (likes, commentaires, « j'aime ») et cadeaux déjà offerts, en deux appels.
  const idsPosts = items.map((i) => i.id);
  type InterRow = { post_id: string; likes: number; commentaires: number; jai_like: boolean };
  type CadeauRow = { cible_id: string; cadeau_id: string; de_id: string; de_prenom: string; icone: string; nom: string; cree_le: string; est_moi: boolean };
  const [{ data: inter }, { data: cadeauxData }] = await Promise.all([
    idsPosts.length ? supabase.rpc('post_interactions', { p_posts: idsPosts }) : Promise.resolve({ data: [] as InterRow[] }),
    idsPosts.length ? supabase.rpc('cadeaux_publications', { p_posts: idsPosts }) : Promise.resolve({ data: [] as CadeauRow[] }),
  ]);
  const interMap = new Map<string, InterRow>();
  for (const r of (inter ?? []) as InterRow[]) interMap.set(r.post_id, r);
  const cadeauxMap = new Map<string, NonNullable<ItemFil['cadeaux']>>();
  for (const c of (cadeauxData ?? []) as CadeauRow[]) {
    const l = cadeauxMap.get(c.cible_id) ?? [];
    l.push({ id: c.cadeau_id, de_prenom: c.de_prenom, icone: c.icone, nom: c.nom, est_moi: c.est_moi });
    cadeauxMap.set(c.cible_id, l);
  }
  const itemsComplets: ItemFil[] = items.map((it) => {
    const r = interMap.get(it.id);
    return { ...it, likes: r?.likes ?? 0, commentaires: r?.commentaires ?? 0, jai_like: r?.jai_like ?? false, cadeaux: cadeauxMap.get(it.id) ?? [] };
  });

  return (
    <>
      <main className="fil-page mb">
        <Fil
          items={itemsComplets}
          annonces={(pubs ?? []) as Annonce[]}
          debut={u && /^[0-9a-f-]{36}$/i.test(u) ? u : undefined}
          post={p && /^[0-9a-f-]{36}$/i.test(p) ? p : undefined}
          peutEcrire={(moi?.verification_level ?? 0) >= 2}
          certifie={(moi?.verification_level ?? 0) >= 3}
          solde={portefeuille?.solde_xof ?? null}
          codeParrain={codeParrainDe(user.id)}
          maVille={moi?.ville ?? null}
          monPays={moi?.pays ?? null}
        />
      </main>
      <Tutoriel />
      <MemberNav actif="decouvrir" />
    </>
  );
}
