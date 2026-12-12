import { notFound, redirect } from 'next/navigation';
import { requireComplet } from '@/lib/auth';
import { chargerCartesProfils, enrichirProfils } from '@/lib/enrichir';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { chargerPublicationsMembre } from '@/lib/stories';
import { urlsPhotos } from '@/lib/photos';
import { FicheMembre, type LienMembre } from '@/components/FicheMembre';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Profil d'un membre consulté depuis le Fil ou les stories (/profil/<id>) : la fiche signature + la barre
 * Like · Message (si match) · Cadeau. Visibilité identique au Fil : compte existant, non suspendu/banni, vérifié
 * (niveau ≥ 2) et aucun blocage d'un côté comme de l'autre. `chargerCartesProfils` lit avec la clé service (bypass
 * RLS) : ces règles sont donc appliquées ici. Les trois dernières publications du Fil viennent de `stories_actives`
 * (mêmes règles de visibilité que le Fil), via `chargerPublicationsMembre`.
 */
export default async function PageProfilMembre({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireComplet();
  if (!UUID.test(id)) notFound();
  if (id === user.id) redirect('/moi');

  const adm = supabaseAdmin();
  const [{ data: cible }, { data: blocage }, { data: premium }, { data: moiProfil }, extras, { data: swipe }, { data: match }, publications, { data: maPhotoRow }] = await Promise.all([
    adm.from('profiles').select('id,prenom,ville,pays,account_status,verification_level').eq('id', id).maybeSingle(),
    adm.from('blocks').select('blocker').or(`and(blocker.eq.${user.id},blocked.eq.${id}),and(blocker.eq.${id},blocked.eq.${user.id})`).maybeSingle(),
    adm.rpc('est_premium', { p_user: user.id }),
    supabase.from('profiles').select('prenom,ville,pays,intention,enfants,interets,langues,verification_level').eq('id', user.id).maybeSingle(),
    enrichirProfils([user.id], supabase),
    adm.from('swipes').select('action').eq('from_user', user.id).eq('to_user', id).maybeSingle(),
    adm.from('matches').select('id').eq('user_a', [user.id, id].sort()[0]).eq('user_b', [user.id, id].sort()[1]).maybeSingle(),
    chargerPublicationsMembre(supabase, id),
    // Ma photo (pour l'écran « C'est un match », identique à celui de Découvrir).
    adm.from('profile_photos').select('path').eq('user_id', user.id).order('position').limit(1).maybeSingle(),
  ]);
  const maPhoto = moiProfil?.prenom ? (await urlsPhotos(adm, [maPhotoRow?.path ?? null])).get(maPhotoRow?.path ?? '') ?? null : null;

  const niveau = cible?.verification_level ?? 0;
  if (!cible || cible.account_status === 'suspended' || cible.account_status === 'banned' || niveau < 2 || blocage) notFound();

  const cartes = await chargerCartesProfils(
    [{ id, prenom: cible.prenom, ville: cible.ville ?? undefined, pays: cible.pays ?? undefined, verification_level: niveau }],
    supabase,
  );
  const carte = cartes.get(id);
  if (!carte) notFound();

  const moiExtra = extras.get(user.id);
  // Lien entre moi et ce membre : match > like déjà envoyé > profil déjà passé (Découvrir) > rien.
  const lien: LienMembre = match?.id ? 'match' : swipe?.action === 'like' ? 'like' : swipe?.action === 'pass' ? 'passe' : 'aucun';
  // Ses trois dernières publications du Fil (photos, vidéos, textes) : toucher l'une ouvre le Fil dessus.
  return (
    <FicheMembre
      c={carte}
      premium={Boolean(premium)}
      lien={lien}
      matchId={match?.id ?? null}
      publications={publications}
      moi={moiProfil?.prenom ? { prenom: moiProfil.prenom, photo: maPhoto, niveau: moiProfil.verification_level ?? 0 } : undefined}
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
