import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChoixAbonnement } from '@/components/ChoixAbonnement';
import { Offres, type PlanPrix } from '@/components/Offres';
import { Chevron } from '@/components/Icons';
import { requireComplet } from '@/lib/auth';
import { getT } from '@/lib/lang';
import { MemberNav } from '@/components/MemberNav';
import '@/app/membre.css';
import '@/app/offres.css';

export const dynamic = 'force-dynamic';

export default async function Abonnement({ searchParams }: { searchParams: Promise<{ paiement?: string; plan?: string }> }) {
  const { paiement, plan: planDemande } = await searchParams;
  if (paiement === 'ok') redirect('/moi?paiement=ok');
  const { supabase, user } = await requireComplet();
  const t = await getT();
  const [{ data: plans }, { data: durees }, { data: abo }] = await Promise.all([
    supabase.from('plans').select('code,prix_xof,duree_jours').order('prix_xof'),
    supabase.from('plan_durees').select('mois,remise_pct'),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
  ]);
  const actif = abo && new Date(abo.expires_at) > new Date();
  const nomPlan = abo?.plan === 'premium' ? t('me.premium') : t('me.essential');
  const mensuels = { essentiel: 5000, premium: 9000, ...Object.fromEntries((plans ?? []).map((p) => [p.code, p.prix_xof])) } as Record<'essentiel' | 'premium', number>;
  const remises = { 1: 0, 3: 15, 6: 25, 12: 35, ...Object.fromEntries((durees ?? []).map((d) => [d.mois, d.remise_pct])) } as Record<1 | 3 | 6 | 12, number>;
  const prix: PlanPrix[] = (plans ?? []).map((p) => ({ code: p.code as PlanPrix['code'], prix: p.prix_xof, jours: p.duree_jours }));

  return (
    <>
    <main className="of-page">
      <Link className="back" href="/moi"><Chevron /> {t('c.back')}</Link>
      <header className="of-tete">
        <h1>{t('ab.heroT')}</h1>
      </header>
      {paiement === 'echec' && <div className="alert" role="alert">{t('ab.fail')}</div>}
      {actif && (
        <section className="ab-actif" aria-label={t('me.subT')}>
          <div className="ab-actif-top"><span className="ab-actif-label">{t('me.subT')}</span><span className="ab-actif-pill">{t('ab.enCours')}</span></div>
          <b className="ab-actif-plan">{nomPlan}</b>
          <div className="ab-actif-bas">
            <span>{t('ab.jusquau')} {t.date(abo.expires_at, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span>{t('ab.jours', { n: Math.max(0, Math.ceil((new Date(abo.expires_at).getTime() - Date.now()) / 86400000)) })}</span>
          </div>
        </section>
      )}
      <p className="small"><Link href="/abonnement/historique">{t('me.pay')}</Link></p>
      <div id="choix"><ChoixAbonnement initial={planDemande === 'essentiel' || planDemande === 'premium' ? planDemande : abo?.plan === 'essentiel' ? 'essentiel' : 'premium'} mensuels={mensuels} remises={remises} labelRenew={Boolean(actif)} /></div>
      <Offres lang={t.lang} plans={prix} actif={actif ? (abo?.plan as 'essentiel' | 'premium') : null} cartes={false} cta={() => null} />
    </main>
    <MemberNav actif="moi" />
    </>
  );
}
