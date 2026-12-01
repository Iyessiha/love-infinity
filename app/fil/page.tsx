import { redirect } from 'next/navigation';
import { requireComplet } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { chargerStories } from '@/lib/stories';
import { urlsPhotos } from '@/lib/photos';
import { MemberNav } from '@/components/MemberNav';
import { Fil, type ItemFil, type Annonce } from '@/components/Fil';
import '@/app/membre.css';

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

export default async function PageFil({ searchParams }: { searchParams: Promise<{ u?: string }> }) {
  const { u } = await searchParams;
  const { supabase, user, profil } = await requireComplet();
  if (profil?.account_status !== 'active') redirect('/decouvrir');
  const adm = supabaseAdmin();
  const [groupes, { data: moi }, premium] = await Promise.all([
    chargerStories(supabase),
    supabase.from('profiles').select('pays,verification_level').eq('id', user.id).maybeSingle(),
    adm.rpc('est_premium', { p_user: user.id }),
  ]);
  const ids = groupes.map((g) => g.user_id);
  type AuteurRow = { id: string; verification_level: number; ville: string | null; pays: string | null; birth_date: string | null };
  type PhotoRow = { user_id: string; path: string; position: number };

  const [{ data: auteurs }, { data: photosAuteurs }, { data: pubs }] = await Promise.all([
    ids.length ? adm.from('profiles').select('id,verification_level,ville,pays,birth_date').in('id', ids) : Promise.resolve({ data: [] as AuteurRow[] }),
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
      }));
    })
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));

  return (
    <>
      <main className="fil-page mb">
        <Fil
          items={items}
          annonces={(pubs ?? []) as Annonce[]}
          debut={u && /^[0-9a-f-]{36}$/i.test(u) ? u : undefined}
          peutEcrire={(moi?.verification_level ?? 0) >= 2}
        />
      </main>
      <MemberNav actif="decouvrir" />
    </>
  );
}
