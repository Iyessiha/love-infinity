import { redirect } from 'next/navigation';
import { Pile, type Carte } from '@/components/Pile';
import { requireComplet } from '@/lib/auth';
import { ApercuProfils, type Apercu } from '@/components/Apercu';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { MemberNav } from '@/components/MemberNav';
import { urlsPhotos } from '@/lib/photos';
import { getT } from '@/lib/lang';
import { estPays } from '@/lib/pays';
import { ENFANTS, ETUDES, RELIGIONS, SITUATIONS_PRO } from '@/lib/profile';
import { enrichirProfils } from '@/lib/enrichir';
import { calculerAffinite, choisirCoupDeCoeurId, sejourEstActif, trierParAffinite, type MonProfilAffinite } from '@/lib/affinite';
import { Tutoriel } from '@/components/Tutoriel';
import { Stories } from '@/components/Stories';
import { chargerStories } from '@/lib/stories';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

type SP = {
  pays?: string; min?: string; max?: string; ville?: string; but?: string;
  tmin?: string; tmax?: string; etu?: string; enf?: string; rel?: string; vf?: string;
  sit?: string;
  ha?: string; dia?: string; tuto?: string;
};

export default async function Decouvrir({ searchParams }: { searchParams: Promise<SP> }) {
  // Compte en attente de validation : aperçu en lecture seule (voir plus bas) ; les autres pages protégées restent fermées.
  const { supabase, user, profil } = await requireComplet();
  const sp = await searchParams;
  const t = await getT();
  if (profil?.account_status !== 'active') {
    // En attente de validation : aperçu en lecture seule, seulement si les photos ont été envoyées.
    const { count: envoyees } = await supabase.from('verifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('kind', 'photos');
    if (!envoyees) redirect('/verification');
    const { data: apercu } = await supabase.rpc('apercu_decouverte');
    type Ligne = Omit<Apercu, 'photo'> & { photo_path: string | null };
    const lignes = (apercu ?? []) as Ligne[];
    const chemins = lignes.map((p) => p.photo_path).filter((c): c is string => !!c && !c.startsWith('https://'));
    const signees = chemins.length ? (await supabaseAdmin().storage.from('photos').createSignedUrls(chemins, 900)).data ?? [] : [];
    const profils: Apercu[] = lignes.map((p) => ({ ...p, photo: p.photo_path?.startsWith('https://') ? p.photo_path : signees.find((s) => s.path === p.photo_path)?.signedUrl ?? null }));
    return (
      <main className="ph" style={{ gap: 12 }}>
        <div className="row"><h1>{t('ap.title')}</h1></div>
        <ApercuProfils profils={profils} />
      </main>
    );
  }

  const f = {
    age_min: Math.max(18, Math.min(99, parseInt(sp.min ?? '', 10) || 18)),
    age_max: Math.max(18, Math.min(99, parseInt(sp.max ?? '', 10) || 99)),
    ville: (sp.ville ?? '').slice(0, 60),
    pays: estPays(sp.pays) ? sp.pays!.toUpperCase() : '',
    intention: ['relation_serieuse', 'mariage', 'amitie', 'decouverte'].includes(sp.but ?? '') ? (sp.but as string) : '',
    tmin: parseInt(sp.tmin ?? '', 10) >= 120 ? parseInt(sp.tmin!, 10) : undefined,
    tmax: parseInt(sp.tmax ?? '', 10) >= 120 && parseInt(sp.tmax ?? '', 10) <= 230 ? parseInt(sp.tmax!, 10) : undefined,
    etu: (ETUDES as readonly string[]).includes(sp.etu ?? '') ? sp.etu : undefined,
    sit: (SITUATIONS_PRO as readonly string[]).includes(sp.sit ?? '') ? sp.sit : undefined,
    enf: ENFANTS.some(([k]) => k === sp.enf) ? sp.enf : undefined,
    rel: (RELIGIONS as readonly string[]).includes(sp.rel ?? '') ? sp.rel : undefined,
    vf: sp.vf === '1',
    ha: sp.ha === '1',
    dia: Boolean(estPays(sp.pays) && sp.dia === '1'),
  };

  // Si l'option Diaspora/Séjours est cochée, élargit la fenêtre RPC pour inclure aussi ceux qui ont ce pays en racines ou prochain séjour
  const paysRpc = f.dia ? null : (f.pays || null);
  const limiteRpc = f.dia || f.ha ? 30 : 18;

  const [{ data: profils }, { data: restants }, { data: moiPhoto }, { data: moiProfil }, { data: abo }, { data: boostEtat }, groupesStories] = await Promise.all([
    supabase.rpc('decouvrir', {
      p_limit: limiteRpc,
      p_age_min: f.age_min,
      p_age_max: f.age_max,
      p_ville: f.dia ? null : (f.ville || null),
      p_pays: paysRpc,
      p_intention: f.intention || null,
      p_taille_min: f.tmin ?? null,
      p_taille_max: f.tmax ?? null,
      p_etudes: f.etu ?? null,
      p_situation_pro: f.sit ?? null,
      p_enfants: f.enf ?? null,
      p_religion: f.rel ?? null,
      p_verif_min: f.vf ? 2 : null,
    }),
    supabase.rpc('likes_restants'),
    supabase.from('profile_photos').select('path').eq('user_id', user.id).order('position').limit(1),
    supabase.from('profiles').select('prenom,ville,pays,intention,enfants,verification_level,tuto_vu,interets,langues').eq('id', user.id).single(),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
    supabase.rpc('etat_boost'),
    chargerStories(supabase),
  ]);
  const abonne = Boolean(abo && new Date(abo.expires_at) > new Date());
  const premium = Boolean(abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date());

  type Ligne = Omit<Carte, 'photos'> & { photos: string[] | null };
  const liste = (profils ?? []) as Ligne[];
  const [urls, extras, { data: passes }] = await Promise.all([
    urlsPhotos(supabase, [...liste.flatMap((p) => p.photos ?? []), moiPhoto?.[0]?.path]),
    enrichirProfils([...liste.map((p) => p.id), user.id], supabase),
    // Profils déjà passés que la base réaffiche : ils viennent après les nouveaux.
    supabase.from('swipes').select('to_user').eq('from_user', user.id).eq('action', 'pass').in('to_user', liste.map((p) => p.id)),
  ]);

  const moiExtra = extras.get(user.id);
  const moiAffinite: MonProfilAffinite = {
    ville: moiProfil?.ville ?? null,
    pays: moiProfil?.pays ?? null,
    origine_pays: moiExtra?.origine_pays ?? null,
    intention: moiProfil?.intention ?? null,
    enfants: moiProfil?.enfants ?? null,
    style_vie: moiExtra?.style_vie ?? null,
    interets: (moiProfil?.interets as string[] | null) ?? [],
    langues: (moiProfil?.langues as string[] | null) ?? [],
    astro: moiExtra?.astro,
  };

  let cartes: Carte[] = liste.map((p) => {
    const extra = extras.get(p.id);
    return {
      ...p,
      ...(extra ?? {}),
      premium: Boolean(p.premium || extra?.premium),
      interets: p.interets ?? [],
      langues: p.langues ?? [],
      photos: (p.photos ?? []).map((x) => urls.get(x)).filter((x): x is string => !!x),
    };
  });

  if (f.dia && f.pays) {
    const code = f.pays.toUpperCase();
    const vNorm = f.ville.trim().toLowerCase();
    cartes = cartes.filter((c) => {
      const matchPays =
        c.pays?.toUpperCase() === code ||
        c.origine_pays?.toUpperCase() === code ||
        (c.sejour_pays?.toUpperCase() === code && (!c.sejour_fin || sejourEstActif(c.sejour_fin)));
      if (!matchPays) return false;
      if (!vNorm) return true;
      return (
        c.ville.toLowerCase().includes(vNorm) ||
        Boolean(c.sejour_ville && c.sejour_ville.toLowerCase().includes(vNorm))
      );
    });
  }

  cartes = trierParAffinite(moiAffinite, cartes);
  if (f.ha) {
    cartes = cartes.filter((c) => calculerAffinite(moiAffinite, c).score >= 80);
  }

  const dejaPasses = new Set((passes ?? []).map((s) => s.to_user as string));
  const nouvelles = cartes.filter((c) => !dejaPasses.has(c.id));
  cartes = [...nouvelles, ...cartes.filter((c) => dejaPasses.has(c.id))];

  const coupDeCoeurId = choisirCoupDeCoeurId(user.id, moiAffinite, nouvelles);
  if (coupDeCoeurId) {
    const idxCdc = cartes.findIndex((c) => c.id === coupDeCoeurId);
    if (idxCdc > 0) {
      const cdc = cartes[idxCdc];
      const sansCdc = cartes.filter((c) => c.id !== coupDeCoeurId);
      const nbBoostes = sansCdc.filter((c) => c.booste && !dejaPasses.has(c.id)).length;
      cartes = [...sansCdc.slice(0, nbBoostes), cdc, ...sansCdc.slice(nbBoostes)];
    }
  }

  return (
    <>
      <main className="mb" style={{ height: '100dvh' }}>
        <Pile
          abonne={abonne}
          cartes={cartes}
          coupDeCoeurId={coupDeCoeurId}
          restants={restants ?? null}
          filtres={f}
          moi={{
            prenom: moiProfil?.prenom ?? '',
            photo: moiPhoto?.[0]?.path ? urls.get(moiPhoto[0].path) ?? null : null,
            ...moiAffinite,
          }}
          peutEcrire={(moiProfil?.verification_level ?? 0) >= 2}
          certifie={(moiProfil?.verification_level ?? 0) >= 3}
          stories={<Stories groupes={groupesStories} peutReagir={(moiProfil?.verification_level ?? 0) >= 2} />}
          premium={premium}
          boost={(boostEtat ?? [])[0] ?? undefined}
        />
        <Tutoriel demarrer={!moiProfil?.tuto_vu} relancer={sp.tuto === '1'} />
      </main>
      <MemberNav actif="decouvrir" />
    </>
  );
}
