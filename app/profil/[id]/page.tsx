import { notFound, redirect } from 'next/navigation';
import { requireComplet } from '@/lib/auth';
import { chargerCartesProfils, enrichirProfils } from '@/lib/enrichir';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { FicheMembre } from '@/components/FicheMembre';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Profil d'un membre consulté depuis le Fil ou les stories (/profil/<id>) : la fiche signature, en lecture seule.
 * Visibilité identique au Fil : compte existant, non suspendu/banni, vérifié (niveau ≥ 2) et aucun blocage d'un côté
 * comme de l'autre. `chargerCartesProfils` lit avec la clé service (bypass RLS) : ces règles sont donc appliquées ici.
 */
export default async function PageProfilMembre({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireComplet();
  if (!UUID.test(id)) notFound();
  if (id === user.id) redirect('/moi');

  const adm = supabaseAdmin();
  const [{ data: cible }, { data: blocage }, { data: premium }, { data: moiProfil }, extras] = await Promise.all([
    adm.from('profiles').select('id,prenom,ville,pays,account_status,verification_level').eq('id', id).maybeSingle(),
    adm.from('blocks').select('blocker').or(`and(blocker.eq.${user.id},blocked.eq.${id}),and(blocker.eq.${id},blocked.eq.${user.id})`).maybeSingle(),
    adm.rpc('est_premium', { p_user: user.id }),
    supabase.from('profiles').select('ville,pays,intention,enfants,interets,langues').eq('id', user.id).maybeSingle(),
    enrichirProfils([user.id], supabase),
  ]);

  const niveau = cible?.verification_level ?? 0;
  if (!cible || cible.account_status === 'suspended' || cible.account_status === 'banned' || niveau < 2 || blocage) notFound();

  const cartes = await chargerCartesProfils(
    [{ id, prenom: cible.prenom, ville: cible.ville ?? undefined, pays: cible.pays ?? undefined, verification_level: niveau }],
    supabase,
  );
  const carte = cartes.get(id);
  if (!carte) notFound();

  const moiExtra = extras.get(user.id);
  return (
    <FicheMembre
      c={carte}
      premium={Boolean(premium)}
      commun={{
        ville: moiProfil?.ville ?? null,
        pays: moiProfil?.pays ?? null,
        intention: moiProfil?.intention ?? null,
        enfants: moiProfil?.enfants ?? null,
        interets: (moiProfil?.interets as string[] | null) ?? [],
        langues: (moiProfil?.langues as string[] | null) ?? [],
        astro: moiExtra?.astro,
        origine_pays: moiExtra?.origine_pays ?? null,
        style_vie: moiExtra?.style_vie ?? null,
      }}
    />
  );
}
