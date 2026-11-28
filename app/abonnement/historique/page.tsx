import Link from 'next/link';
import { Chevron } from '@/components/Icons';
import { MemberNav } from '@/components/MemberNav';
import { requireComplet } from '@/lib/auth';
import { getT } from '@/lib/lang';
import '@/app/membre.css';
import '@/app/offres.css';

export const dynamic = 'force-dynamic';

/** Historique des paiements et abonnement en cours du membre (lecture de ses seules lignes, via RLS). */
export default async function HistoriquePaiements() {
  const { supabase, user } = await requireComplet();
  const t = await getT();
  const [{ data: abo }, { data: paiements }] = await Promise.all([
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
    supabase.from('paiements').select('id,plan,montant_xof,mois,statut,genius_reference,cree_le,paye_le,code_promo').eq('user_id', user.id).neq('statut', 'pending').order('cree_le', { ascending: false }).limit(100),
  ]);
  const actif = Boolean(abo && new Date(abo.expires_at) > new Date());
  const jours = abo ? Math.max(0, Math.ceil((new Date(abo.expires_at).getTime() - Date.now()) / 86400000)) : 0;
  const nomPlan = (p?: string | null) => (p === 'premium' ? t('me.premium') : t('me.essential'));
  const fcfa = (n: number) => `${new Intl.NumberFormat(t.lang === 'en' ? 'en-US' : 'fr-FR').format(n)} FCFA`;
  const jour = (d: string) => t.date(d, { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <main className="of-page">
        <Link className="back" href="/abonnement"><Chevron /> {t('c.back')}</Link>
        <header className="of-tete">
          <h1>{t('hp.title')}</h1>
        </header>

        <section className="card col" style={{ gap: 6 }}>
          <h2 style={{ fontSize: 18 }}>{t('hp.current')}</h2>
          {actif && abo ? (
            <>
              <p><strong>{nomPlan(abo.plan)}</strong> · {t('hp.until', { date: jour(abo.expires_at) })}</p>
              <p className="small">{t('hp.left', { n: jours })}</p>
            </>
          ) : (
            <p>{abo ? t('hp.ended', { plan: nomPlan(abo.plan), date: jour(abo.expires_at) }) : t('hp.none')}</p>
          )}
          <Link className="cta ghost" style={{ height: 46, fontSize: 15, marginTop: 8 }} href="/abonnement#choix">{actif ? t('hp.renew') : t('hp.subscribe')}</Link>
        </section>

        <section className="card col" style={{ gap: 12 }}>
          <h2 style={{ fontSize: 18 }}>{t('hp.history')}</h2>
          {!paiements?.length ? (
            <p className="small">{t('hp.empty')}</p>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
              {paiements.map((p) => (
                <li key={p.id} style={{ borderTop: '1px solid #E6D6CC', paddingTop: 12, display: 'grid', gap: 4 }}>
                  <div className="row" style={{ gap: 8 }}>
                    <strong>{nomPlan(p.plan)} · {t('hp.months', { n: p.mois ?? 1 })}</strong>
                    <span className="sp" />
                    <strong>{fcfa(p.montant_xof)}</strong>
                  </div>
                  <div className="row small" style={{ gap: 8 }}>
                    <span>{jour(p.paye_le ?? p.cree_le)}</span>
                    <span className="sp" />
                    <span>{t(`hp.st.${p.statut}`)}</span>
                  </div>
                  {p.code_promo && <p className="small">{t('hp.promo', { code: p.code_promo })}</p>}
                  {p.genius_reference && <p className="small">{t('hp.ref', { ref: p.genius_reference })}</p>}
                </li>
              ))}
            </ul>
          )}
          <p className="small">
            {t('hp.help')}{' '}
            <a href="mailto:contact@loveinfinity.app?subject=Paiement">contact@loveinfinity.app</a>
          </p>
        </section>
      </main>
      <MemberNav actif="moi" />
    </>
  );
}
