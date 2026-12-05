import { Logo } from '@/components/Logo';
import Link from 'next/link';
import { BoostCarte } from '@/components/BoostCarte';
import { CadeauAnniversaire, type EtatCadeau } from '@/components/CadeauAnniversaire';
import { CarteParcours } from '@/components/GuideApp';
import { UpsellCarte } from '@/components/UpsellCarte';
import { MoiOnglets } from '@/components/MoiOnglets';
import { CarteParrainage } from '@/components/CarteParrainage';
import { CarteAmbassadeur, type AmbassadeurInfo } from '@/components/CarteAmbassadeur';
import { codeParrainDe } from '@/lib/parrainage';
import { Montant } from '@/components/Devise';
import { lireTarifs } from '@/lib/tarifs';
import { MemberNav } from '@/components/MemberNav';
import { PaiementBandeau } from '@/components/PaiementBandeau';
import { CompassIcon, CrownIcon, ShieldIcon, HeartIcon, UserIcon, LockIcon, FlagIcon, SettingsIcon, ChevronRight, CardIcon, EditIcon, WalletIcon, ImageIcon } from '@/components/Icons';
import { requireComplet } from '@/lib/auth';
import { urlsPhotos } from '@/lib/photos';
import { getT } from '@/lib/lang';
import { lieu } from '@/lib/pays';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';


export default async function Moi({ searchParams }: { searchParams: Promise<{ paiement?: string }> }) {
  const { paiement } = await searchParams;
  const { supabase, user } = await requireComplet();
  const t = await getT();
  const [{ data: p }, { data: photos }, { data: abo }, { data: restants }, { data: likes }, { data: matchs }, { data: boost }, { data: cadeauAnniv }, { data: portefeuille }] = await Promise.all([
    supabase.from('profiles').select('prenom,birth_date,ville,pays,bio,intention,profession,verification_level,account_status,taille_cm,etudes,situation_pro,langues,interets,theme').eq('id', user.id).single(),
    supabase.from('profile_photos').select('path').eq('user_id', user.id).order('position'),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
    supabase.rpc('likes_restants'),
    supabase.rpc('likes_recus'),
    supabase.rpc('mes_matchs'),
    supabase.rpc('etat_boost'),
    supabase.rpc('etat_cadeau_anniversaire'),
    // Solde du portefeuille (RLS propriétaire) : carte visible dès l'ouverture de « Moi ».
    supabase.from('portefeuilles').select('solde_xof').eq('user_id', user.id).maybeSingle(),
  ]);
  // Cadeau d'anniversaire (jour J ou J+1) : absent tant que la migration 0054 n'est pas appliquée.
  const ligneCadeau = (cadeauAnniv ?? [])[0] as { jour_anniversaire: boolean; disponible: boolean; actif_jusqua: string | null } | undefined;
  const etatCadeau: EtatCadeau = ligneCadeau
    ? { jour: Boolean(ligneCadeau.jour_anniversaire), disponible: Boolean(ligneCadeau.disponible), actifJusqua: ligneCadeau.actif_jusqua ?? null }
    : { jour: false, disponible: false, actifJusqua: null };
  const { plans } = await lireTarifs();
  let parrainValides = 0;
  let parrainAttente = 0;
  try {
    const { data: pars } = await supabase.from('parrainages').select('statut').eq('parrain_id', user.id);
    for (const row of pars ?? []) {
      if (row.statut === 'valide') parrainValides += 1;
      else if (row.statut === 'en_attente') parrainAttente += 1;
    }
  } catch { /* 0050 non encore appliquée */ }
  const codeParrain = codeParrainDe(user.id);
  let ambInfo: AmbassadeurInfo = { statut: 'aucun', inscrits: 0, abonnements: 0, totalXof: 0, retireXof: 0, disponibleXof: 0 };
  try {
    const { data: amb } = await supabase.from('ambassadeurs').select('statut,telephone_momo').eq('user_id', user.id).maybeSingle();
    if (amb) {
      const [{ data: gains }, { data: retraits }] = await Promise.all([
        supabase.from('ambassadeur_gains').select('type,montant_xof').eq('ambassadeur_id', user.id),
        supabase.from('ambassadeur_retraits').select('montant_xof,statut').eq('ambassadeur_id', user.id).in('statut', ['en_attente', 'paye']),
      ]);
      const inscrits = (gains ?? []).filter((g) => g.type === 'inscription').length;
      const abonnements = (gains ?? []).filter((g) => g.type === 'abonnement').length;
      const totalXof = (gains ?? []).reduce((s, g) => s + g.montant_xof, 0);
      const retireXof = (retraits ?? []).reduce((s, r) => s + r.montant_xof, 0);
      ambInfo = {
        statut: amb.statut as AmbassadeurInfo['statut'],
        inscrits,
        abonnements,
        totalXof,
        retireXof,
        disponibleXof: Math.max(0, totalXof - retireXof),
        telephoneMomo: amb.telephone_momo,
      };
    }
  } catch { /* 0051 non encore appliquée */ }
  const etatBoost = (boost ?? [])[0] as { actif_jusqua: string | null; prochain: string | null } | undefined;
  const urls = await urlsPhotos(supabase, (photos ?? []).map((x) => x.path));
  const photo = photos?.[0]?.path ? urls.get(photos[0].path) : undefined;
  const age = p?.birth_date ? Math.floor((Date.now() - new Date(p.birth_date).getTime()) / 31557600000) : null;
  const actif = Boolean(abo && new Date(abo.expires_at) > new Date());
  const niveau = p?.verification_level ?? 0;
  const nbPhotos = (photos ?? []).length;
  // Total toujours 100 : photos 24 + bio 12 + centres d'intérêt 12 + vérification 27 + métier 8 + études 5 + langues 5 + taille 4 + situation pro 3.
  const points = Math.min(3, nbPhotos) * 8 + (p?.bio ? 12 : 0) + (p?.profession ? 8 : 0) + (p?.taille_cm ? 4 : 0) + (p?.etudes ? 5 : 0) + (p?.situation_pro ? 3 : 0) + ((p?.langues ?? []).length ? 5 : 0) + ((p?.interets ?? []).length >= 3 ? 12 : 0) + niveau * 9;
  const force = Math.min(100, points);
  type Manque = { cle: string; n?: number; pts: number; href: string };
  const manques: Manque[] = [
    nbPhotos < 3 ? { cle: 'photos', n: 3 - nbPhotos, pts: (3 - nbPhotos) * 8, href: '/moi/modifier' } : null,
    !p?.bio ? { cle: 'bio', pts: 12, href: '/moi/modifier' } : null,
    (p?.interets ?? []).length < 3 ? { cle: 'interests', pts: 12, href: '/moi/modifier' } : null,
    niveau < 3 ? { cle: 'verify', pts: (3 - niveau) * 9, href: niveau === 2 ? '/verification/document' : '/verification' } : null,
    !p?.profession ? { cle: 'job', pts: 8, href: '/moi/modifier' } : null,
    !p?.etudes ? { cle: 'studies', pts: 5, href: '/moi/modifier' } : null,
    !p?.situation_pro ? { cle: 'workStatus', pts: 3, href: '/moi/modifier' } : null,
    !(p?.langues ?? []).length ? { cle: 'langs', pts: 5, href: '/moi/modifier' } : null,
    !p?.taille_cm ? { cle: 'height', pts: 4, href: '/moi/modifier' } : null,
  ].filter((x): x is Manque => x !== null).sort((a, b) => b.pts - a.pts).slice(0, 3);
  const R = 26, C = 2 * Math.PI * R;

  return (
    <>
      <main className="mb">
        <header className="mb-top"><Logo width={34} /><h1>{t('me.title')}</h1><span className="sp" /><Link className="mb-ico" href="/moi/parametres" aria-label={t('me.settings')}><SettingsIcon /></Link></header>

        {paiement === 'ok' && <PaiementBandeau actif={actif} plan={abo?.plan === 'premium' ? t('me.premium') : t('me.essential')} />}

        <div className="moi-carte" data-theme={actif && abo?.plan === 'premium' && p?.theme && p.theme !== 'classique' ? p.theme : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Link className="moi-ph" href="/moi/apercu" aria-label={t('me.preview')}>{photo && <img src={photo} alt={t('me.mainPhoto')} />}</Link>
          {!photo && <Link className="moi-addph" href="/moi/modifier">{t('me.addPhoto')}</Link>}
          <Link className="moi-edit" href="/moi/modifier" aria-label={t('me.edit')}><EditIcon size={20} /></Link>
          {(niveau > 0 || (actif && abo?.plan === 'premium')) && (
            <div className="moi-badges">
              {niveau > 0 && <span className={`fiche-badge-verif${niveau >= 3 ? ' certif' : ''}`}><ShieldIcon size={13} />{t(niveau >= 3 ? 'badge.verif3' : niveau === 2 ? 'badge.verif2' : 'lvl.1')}</span>}
              {actif && abo?.plan === 'premium' && <em className="badge-prem"><CrownIcon size={13} />{t('badge.premium')}</em>}
            </div>
          )}
          <div className="t">
            <b>{p?.prenom}{age ? `, ${age}` : ''}</b>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{[lieu(p?.ville, p?.pays, t.lang), p?.profession].filter(Boolean).join(' · ')}</span>
          </div>
        </div>

        <div className="stats">
          <div><b>{(matchs ?? []).length}</b><span>{t('me.matches')}</span></div>
          <div><b>{(likes ?? []).length}</b><span>{t('me.likesIn')}</span></div>
          <div><b>{restants === null ? '∞' : restants}</b><span>{t('me.likesLeft')}</span></div>
        </div>

        {/* Portefeuille : solde et recharge à portée de main (la fiche détaillée reste sur /moi/portefeuille). */}
        <Link className="moi-pw" href="/moi/portefeuille" aria-label={t('me.wallet')}>
          <span className="moi-pw-ico" aria-hidden="true"><WalletIcon size={22} /></span>
          <span className="moi-pw-txt">
            <small>{t('me.wallet')}</small>
            <b><Montant xof={portefeuille?.solde_xof ?? 0} loc={t.lang} /></b>
          </span>
          <span className="moi-pw-cta">{t('pw.topup')}</span>
        </Link>

        {/* Ton parcours : les 8 étapes qui débloquent l'app, cochées en direct ; rouvre le guide de découverte. */}
        <CarteParcours />

        <section className="card col" aria-label={t('me.subT')} style={{ gap: 10, border: '2px solid #E8873A', background: 'linear-gradient(160deg,#FFF6EC,#FFFFFF)' }}>
          <div className="row"><h2 style={{ fontSize: 18 }}>{t('me.subT')}</h2><span className="sp" /><span className="badge-prem">{actif ? (abo?.plan === 'premium' ? t('me.premium') : t('me.essential')) : t('me.free')}</span></div>
          <p className="small" style={{ margin: 0 }}>{actif ? t('me.subActive', { plan: abo?.plan === 'premium' ? t('me.premium') : t('me.essential'), date: t.date(abo!.expires_at, { day: 'numeric', month: 'long', year: 'numeric' }) }) : t('me.subFree')}</p>
          <Link className="cta or" style={{ height: 50, fontSize: 16 }} href="/abonnement">{actif ? t('me.subRenew') : t('me.subGo')}</Link>
        </section>

        <CadeauAnniversaire prenom={p?.prenom} etat={etatCadeau} />

        <BoostCarte premium={actif && abo?.plan === 'premium'}actifJusqua={etatBoost?.actif_jusqua ?? null} prochain={etatBoost?.prochain ?? null} />

        <section className="moi-style" aria-label={t('me.styleT')}>
          <h2>{t('me.styleT')}</h2>
          <p>{actif && abo?.plan === 'premium' ? t('me.styleOn') : t('me.styleOff')}</p>
          <div className="moi-motifs" aria-hidden="true">
            {['berbere', 'zellige', 'emeraude', 'vagues', 'pivoine', 'kente', 'mandala'].map((th) => <i key={th} style={{ backgroundImage: `url(/themes/${th}.jpg)` }} />)}
          </div>
          <Link className="cta" href={actif && abo?.plan === 'premium' ? '/moi/style' : '/abonnement'}>{actif && abo?.plan === 'premium' ? t('me.styleCta') : t('me.styleCtaOff')}</Link>
        </section>

        <MoiOnglets
          profil={
            <div className="col" style={{ gap: 14 }}>
              {force < 100 && (
                <section className="force" aria-label={t('me.strength', { n: force })}>
                  <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r={R} fill="none" stroke="rgba(74,14,46,.12)" strokeWidth="6" /><circle cx="32" cy="32" r={R} fill="none" stroke="#E8873A" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - force / 100)} transform="rotate(-90 32 32)" /></svg>
                  <div><b>{t('me.strength', { n: force })}</b><span>{t('me.missing')}</span>
                    <ul className="force-liste">{manques.map((m) => <li key={m.cle}><Link href={m.href}>{t(`me.m.${m.cle}`, { n: m.n ?? 0 })} <i>+{m.pts} %</i></Link></li>)}</ul>
                  </div>
                </section>
              )}

              <div className="liste-lien">
                <Link href="/moi/modifier"><UserIcon size={20} /> {t('me.edit')}</Link>
                <Link href="/moi/apercu"><UserIcon size={20} /> {t('me.preview')}</Link>
                <Link href="/moi/publications"><ImageIcon size={20} /> {t('pub.title')}</Link>
                <Link href="/decouvrir?tuto=1"><CompassIcon size={20} /> {t('tu.redo')}</Link>
                <Link href="/moi/parametres"><SettingsIcon size={20} /> {t('me.settings')}</Link>
                <form action="/auth/signout" method="post"><button type="submit">{t('me.signout')}</button></form>
              </div>
            </div>
          }
          confiance={
            <div className="col" style={{ gap: 14 }}>
              <CarteParrainage code={codeParrain} valides={parrainValides} enAttente={parrainAttente} />
              <CarteAmbassadeur info={ambInfo} niveau={niveau} />

              {!(actif && abo?.plan === 'premium') && <UpsellCarte t={t} plan={actif ? 'essentiel' : 'gratuit'} prix={(actif ? plans.find((x) => x.code === 'premium') : plans.find((x) => x.code === 'essentiel'))?.prix ?? (actif ? 9000 : 5000)} />}

              <section className="card col" style={{ gap: 12 }}>
                <div className="row"><h2 style={{ fontSize: 18 }}>{t('me.trust')}</h2><span className="sp" /><span className="small">{t(`me.st.${p?.account_status ?? 'pending'}`)}</span></div>
                <div className="niveaux">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className={`nv-ligne${niveau >= n ? ' ok' : ''}`}><span className="pt"><ShieldIcon size={14} /></span>{t(`lvl.${n}`)}{niveau >= n ? '' : <span className="small" style={{ marginLeft: 'auto' }}>{t('me.todo')}</span>}</div>
                  ))}
                </div>
                {niveau < 2 && <Link className="cta ghost" style={{ height: 46, fontSize: 15 }} href="/verification">{t('me.complete')}</Link>}
                {niveau === 2 && (
                  <div className="moi-certif" role="status">
                    <b>🛡️ {t('me.certifT')}</b>
                    <p className="small">{t('me.certifP')}</p>
                    <Link className="cta" style={{ height: 44, fontSize: 15 }} href="/verification/document">{t('me.certifCta')}</Link>
                  </div>
                )}
                {niveau >= 2 && p?.account_status === 'pending' && (
                  <p className="small" style={{ margin: 0, color: '#8a3d0a', fontWeight: 700 }}>⚠️ {t('me.idRequired')}</p>
                )}
              </section>

              {p?.bio && <section className="card"><h2 style={{ fontSize: 18, marginBottom: 6 }}>{t('me.aboutMe')}</h2><p>{p.bio}</p>{p.intention && <p className="small" style={{ marginTop: 8 }}>{t('me.looking', { x: t.v(p.intention) })}</p>}</section>}

              <div className="liste-lien">
                <Link href="/abonnement"><CrownIcon size={20} /> {t('me.sub')} <span className="fin">{actif ? (abo?.plan === 'premium' ? t('me.premium') : t('me.essential')) : t('me.free')}</span></Link>
                <Link href="/abonnement/historique"><CardIcon size={20} /> {t('me.pay')}</Link>
                <Link href="/moi/portefeuille"><WalletIcon size={20} /> {t('me.wallet')}</Link>
                <Link href="/securite"><LockIcon size={20} /> {t('me.security')}</Link>
                <Link href="/faq"><FlagIcon size={20} /> {t('me.help')}</Link>
              </div>
            </div>
          }
        />
      </main>
      <MemberNav actif="moi" />
    </>
  );
}
