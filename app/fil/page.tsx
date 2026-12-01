import { redirect } from 'next/navigation';
import { requireComplet } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { chargerStories } from '@/lib/stories';
import { MemberNav } from '@/components/MemberNav';
import { Fil, type ItemFil, type Annonce } from '@/components/Fil';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

export default async function PageFil({ searchParams }: { searchParams: Promise<{ u?: string }> }) {
  const { u } = await searchParams;
  const { supabase, user, profil } = await requireComplet();
  if (profil?.account_status !== 'active') redirect('/decouvrir');
  const adm = supabaseAdmin();
  const [groupes, { data: moi }, premium] = await Promise.all([
    chargerStories(supabase),
    supabase.from('profiles').select('pays').eq('id', user.id).maybeSingle(),
    adm.rpc('est_premium', { p_user: user.id }),
  ]);
  const ids = groupes.map((g) => g.user_id);
  // Les auteurs et les publicités sont indépendants : on les charge en même temps plutôt que l'un après l'autre.
  const [{ data: auteurs }, { data: pubs }] = await Promise.all([
    ids.length ? adm.from('profiles').select('id,verification_level').in('id', ids) : Promise.resolve({ data: [] as { id: string; verification_level: number }[] }),
    premium.data ? Promise.resolve({ data: [] }) : supabase.rpc('annonces_actives', { p_pays: moi?.pays ?? '' }),
  ]);
  const niveau = new Map((auteurs ?? []).map((a) => [a.id, a.verification_level as number]));
  const items: ItemFil[] = groupes
    .filter((g) => g.est_moi || (niveau.get(g.user_id) ?? 0) >= 2)
    .flatMap((g) => g.items.map((it) => ({ ...it, user_id: g.user_id, prenom: g.prenom, est_moi: g.est_moi, niveau: niveau.get(g.user_id) ?? 0 })))
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  return (
    <>
      <main className="fil-page mb"><Fil items={items} annonces={(pubs ?? []) as Annonce[]} debut={u && /^[0-9a-f-]{36}$/i.test(u) ? u : undefined} /></main>
      <MemberNav actif="decouvrir" />
    </>
  );
}
