import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChoixAbonnement } from '@/components/ChoixAbonnement';
import { Offres, type PlanPrix } from '@/components/Offres';
import { CardIcon, Check, ChevronLeft, CrownIcon, ShieldIcon, SparklesIcon } from '@/components/Icons';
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
  const actif = Boolean(abo && new Date(abo.expires_at) > new Date());
  const planActuel: 'essentiel' | 'premium' | null = actif && (abo?.plan === 'essentiel' || abo?.plan === 'premium') ? abo.plan : null;
  const nomPlan = planActuel === 'premium' ? t('me.premium') : t('me.essential');
  const mensuels = { essentiel: 5000, premium: 9000, ...Object.fromEntries((plans ?? []).map((p) => [p.code, p.prix_xof])) } as Record<'essentiel' | 'premium', number>;
  const remises = { 1: 0, 3: 15, 6: 25, 12: 35, ...Object.fromEntries((durees ?? []).map((d) => [d.mois, d.remise_pct])) } as Record<1 | 3 | 6 | 12, number>;
  const prix: PlanPrix[] = (plans ?? []).map((p) => ({ code: p.code as PlanPrix['code'], prix: p.prix_xof, jours: p.duree_jours }));
  const joursRestants = abo ? Math.max(0, Math.ceil((new Date(abo.expires_at).getTime() - Date.now()) / 86400000)) : 0;

  return (
    <>
      <main className="of-page ab-page">
        <div className="ab-topbar">
          <Link className="ab-nav-btn" href="/moi">
            <ChevronLeft size={18} />
            <span>{t('c.back')}</span>
          </Link>
          <Link className="ab-nav-btn hist" href="/abonnement/historique">
            <CardIcon size={17} />
            <span>{t('me.pay')}</span>
          </Link>
        </div>

        <header className="of-tete ab-hero">
          <h1>{t('ab.heroT')}</h1>
          <p>{t('ab.heroP')}</p>
          <div className="ab-garanties">
            <span><ShieldIcon size={14} /> {t('ab.trust1')}</span>
            <span><CardIcon size={14} /> {t('ab.trust2')}</span>
            <span><Check size={14} /> {t('ab.trust3')}</span>
          </div>
        </header>

        {paiement === 'echec' && <div className="alert" role="alert">{t('ab.fail')}</div>}

        {actif && abo && (
          <section className={`ab-actif${planActuel === 'premium' ? ' est-prem' : ''}`} aria-label={t('me.subT')}>
            <div className="ab-actif-top">
              <span className="ab-actif-label">
                {planActuel === 'premium' ? <CrownIcon size={15} /> : <SparklesIcon size={15} />}
                {t('me.subT')}
              </span>
              <span className="ab-actif-pill">{t('ab.enCours')}</span>
            </div>
            <b className="ab-actif-plan">{nomPlan}</b>
            <div className="ab-actif-bas">
              <span>{t('ab.jusquau')} {t.date(abo.expires_at, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span className="ab-jours-pill">{t('ab.jours', { n: joursRestants })}</span>
            </div>
          </section>
        )}

        <div id="choix" className="ab-choix-wrap">
          <ChoixAbonnement
            initial={planDemande === 'essentiel' || planDemande === 'premium' ? planDemande : planActuel === 'essentiel' ? 'essentiel' : 'premium'}
            mensuels={mensuels}
            remises={remises}
            labelRenew={actif}
            planActuel={planActuel}
          />
        </div>

        <Offres lang={t.lang} plans={prix} actif={planActuel} cartes={false} cta={() => null} />
      </main>
      <MemberNav actif="moi" />
    </>
  );
}
