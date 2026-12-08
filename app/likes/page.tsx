import { Logo } from '@/components/Logo';
import Link from 'next/link';
import { LikesGrille, type LikeRecu } from '@/components/LikesGrille';
import { MemberNav } from '@/components/MemberNav';
import { Tutoriel } from '@/components/Tutoriel';
import { CrownIcon, GiftIcon, MsgIcon } from '@/components/Icons';
import { requireActif } from '@/lib/auth';
import { chargerCartesProfils } from '@/lib/enrichir';
import { urlsPhotos } from '@/lib/photos';
import { getT } from '@/lib/lang';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

type Ligne = {
  id: string;
  prenom: string;
  age: number;
  ville: string;
  pays: string;
  verification_level: number;
  photo_path: string | null;
  note: string | null;
  cree_le?: string | null;
  cadeau_id?: string | null;
  cadeau_nom?: string | null;
  cadeau_icone?: string | null;
  cadeau_prix_xof?: number | null;
  cadeau_net_xof?: number | null;
  cadeau_cree_le?: string | null;
  cadeau_remercie?: boolean | null;
};

export default async function Likes() {
  const { supabase, user } = await requireActif();
  const t = await getT();
  // Ouvrir sa file de likes marque les cadeaux d'attention reçus comme « vus » (fin de la vue garantie).
  const [{ data }, { data: abo }, { data: moi }, { data: moiPhoto }, { error: errVus }] = await Promise.all([
    supabase.rpc('likes_recus'),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
    supabase.from('profiles').select('prenom,account_status,interets,langues').eq('id', user.id).single(),
    supabase.from('profile_photos').select('path').eq('user_id', user.id).order('position').limit(1),
    supabase.rpc('marquer_cadeaux_profil_vus'),
  ]);
  if (errVus) console.error('marquer_cadeaux_profil_vus', errVus.message);

  const liste = (data ?? []) as Ligne[];
  const premium = Boolean(abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date());
  const seuilRecent = Date.now() - 24 * 3600 * 1000;

  // Sans offre Premium, ni identifiant réel, ni nom, ni ville, ni photo n'est envoyé au navigateur : le flou ne peut pas être contourné.
  // Exception : un like accompagné d'un cadeau d'attention est révélé (c'est la promesse faite à l'envoyeur).
  const revelables = premium ? liste : liste.filter((l) => l.cadeau_id);
  const [cartesMap, moiUrls] = revelables.length > 0
    ? await Promise.all([
        chargerCartesProfils(revelables, supabase),
        urlsPhotos(supabase, [moiPhoto?.[0]?.path]),
      ])
    : [new Map(), new Map<string, string>()];

  const nbNotes = liste.filter((l) => Boolean(l.note?.trim())).length;
  const nbCadeaux = liste.filter((l) => l.cadeau_id).length;

  const likes: LikeRecu[] = liste.map((l, idx) => {
    const recent = Boolean(l.cree_le && new Date(l.cree_le).getTime() >= seuilRecent);
    const cadeau = l.cadeau_id
      ? { id: l.cadeau_id, nom: l.cadeau_nom ?? '', icone: l.cadeau_icone ?? '', prix: l.cadeau_prix_xof ?? 0, net: l.cadeau_net_xof ?? 0, creeLe: l.cadeau_cree_le ?? l.cree_le ?? new Date().toISOString(), remercie: Boolean(l.cadeau_remercie) }
      : null;
    if (!premium && !cadeau) {
      return {
        id: `lk-${idx}`,
        prenom: null,
        age: null,
        ville: null,
        pays: null,
        niveau: 0,
        note: l.note ? t('likes.msgIn') : null,
        photo: null,
        recent,
        cadeau,
      };
    }
    const carte = cartesMap.get(l.id);
    return {
      cadeau,
      id: l.id,
      prenom: l.prenom,
      age: l.age,
      ville: l.ville,
      pays: l.pays,
      niveau: l.verification_level,
      note: l.note,
      photo: carte?.photos?.[0] ?? null,
      recent,
      carte,
    };
  });

  return (
    <>
      <main className="mb">
        <header className="mb-top">
          <Logo width={34} />
          <h1>{t('likes.title')}</h1>
          {liste.length > 0 && <span className="sec-compteur">{liste.length}</span>}
        </header>
        {liste.length > 0 && <p className="sec-intro">{t('likes.sub')}</p>}

        {moi?.account_status !== 'active' && <div className="erreur">{t('likes.needActive')}</div>}

        {liste.length === 0 ? (
          <div className="vide vide-carte">
            <div className="rond-deco"><img src="/brand/mark.png" alt="" width={38} height={34} /></div>
            <h2>{t('likes.emptyT')}</h2>
            <p>{t('likes.emptyP')}</p>
            <Link className="cta" style={{ maxWidth: 300 }} href="/decouvrir">{t('likes.keepSwiping')}</Link>
            <small className="vide-ou">{t('c.or')}</small>
            <Link className="cta ghost" style={{ maxWidth: 300 }} href="/moi/modifier">{t('likes.improve')}</Link>
          </div>
        ) : (
          <>
            {!premium && (
              <section className="bandeau lk-upsell" aria-label={t('likes.premium')}>
                <div className="bandeau-tete">
                  <span className="bandeau-ico"><CrownIcon size={18} /></span>
                  <h2>{t.n('likes.banner', liste.length)}</h2>
                </div>
                {nbNotes > 0 && (
                  <p className="lk-upsell-notes">
                    <MsgIcon size={15} /> {t.n('likes.bannerNotes', nbNotes)}
                  </p>
                )}
                {nbCadeaux > 0 && (
                  <p className="lk-upsell-notes">
                    <GiftIcon size={15} /> {t.n('likes.bannerGifts', nbCadeaux)}
                  </p>
                )}
                <p>{t('likes.bannerP')}</p>
                <Link className="cta or" href="/abonnement?plan=premium#choix">
                  <CrownIcon size={17} /> {t('likes.premium')}
                </Link>
              </section>
            )}
            <LikesGrille
              likes={likes}
              premium={premium}
              moi={{
                prenom: moi?.prenom ?? '',
                photo: moiPhoto?.[0]?.path ? moiUrls.get(moiPhoto[0].path) ?? null : null,
                interets: (moi?.interets as string[] | null) ?? [],
                langues: (moi?.langues as string[] | null) ?? [],
              }}
            />
          </>
        )}
      </main>
      <Tutoriel />
      <MemberNav actif="likes" />
    </>
  );
}
