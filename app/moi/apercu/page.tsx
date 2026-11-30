import { requireComplet } from '@/lib/auth';
import { urlsPhotos } from '@/lib/photos';
import { ApercuFiche } from '@/components/ApercuFiche';
import type { Carte } from '@/components/Pile';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

/** Aperçu de sa propre fiche, telle que la voient les autres membres. */
export default async function Apercu() {
  const { supabase, user } = await requireComplet();
  const [{ data: p }, { data: photos }, { data: abo }] = await Promise.all([
    supabase.from('profiles').select('prenom,birth_date,ville,pays,bio,intention,profession,verification_level,taille_cm,etudes,langues,interets,theme,prompts,created_at').eq('id', user.id).single(),
    supabase.from('profile_photos').select('path').eq('user_id', user.id).order('position'),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
  ]);
  const urls = await urlsPhotos(supabase, (photos ?? []).map((x) => x.path));
  const age = p?.birth_date ? Math.floor((Date.now() - new Date(p.birth_date).getTime()) / 31557600000) : 0;
  const premium = Boolean(abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date());
  const carte: Carte = {
    id: user.id,
    prenom: p?.prenom ?? '',
    age,
    ville: p?.ville ?? '',
    pays: p?.pays ?? undefined,
    bio: p?.bio ?? null,
    intention: p?.intention ?? null,
    profession: p?.profession ?? null,
    interets: (p?.interets as string[] | null) ?? [],
    langues: (p?.langues as string[] | null) ?? [],
    verification_level: p?.verification_level ?? 0,
    taille_cm: p?.taille_cm ?? null,
    etudes: p?.etudes ?? null,
    membre_depuis: p?.created_at ?? new Date().toISOString(),
    photos: (photos ?? []).map((x) => urls.get(x.path)).filter((u): u is string => Boolean(u)),
    theme: premium ? p?.theme ?? undefined : undefined,
    prompts: (p?.prompts as { q: string; a: string }[] | null) ?? [],
    premium,
  };
  return <ApercuFiche c={carte} />;
}
