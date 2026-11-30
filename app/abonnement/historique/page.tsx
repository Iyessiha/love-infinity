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
  const liste = paiements ?? [];
  const payes = liste.filter((p) => p.statut === 'paid');
  const total = payes.reduce((s, p) => s + (p.montant_xof ?? 0), 0);
  const dernier = payes[0];

  return (
    <>
      <main className="of-page pm">
        <Link className="back" href="/abonnement"><Chevron /> {t('c.back')}</Link>
        <header className="of-tete">
          <h1>{t('hp.title')}</h1>
        </header>

        {actif && abo ? (
          <section className="ab-actif" aria-label={t('hp.current')}>
            <div className="ab-actif-top"><span className="ab-actif-label">{t('hp.current')}</span><span className="ab-actif-pill">{t('ab.enCours')}</span></div>
            <b className="ab-actif-plan">{nomPlan(abo.plan)}</b>
            <div className="ab-actif-bas">
              <span>{t('hp.until', { date: jour(abo.expires_at) })}</span>
              <span>{t('hp.left', { n: jours })}</span>
            </div>
            <Link className="cta or" style={{ height: 46, fontSize: 15, marginTop: 14, position: 'relative' }} href="/abonnement#choix">{t('hp.renew')}</Link>
          </section>
        ) : (
          <section className="hp-carte hp-vide">
            <h2>{t('hp.current')}</h2>
            <p>{abo ? t('hp.ended', { plan: nomPlan(abo.plan), date: jour(abo.expires_at) }) : t('hp.none')}</p>
            <Link className="cta or" style={{ height: 46, fontSize: 15 }} href="/abonnement#choix">{t('hp.subscribe')}</Link>
          </section>
        )}

        <div className="hp-stats" role="list">
          <div role="listitem"><span>{t('hp.totalPaid')}</span><b>{fcfa(total)}</b></div>
          <div role="listitem"><span>{t('hp.count')}</span><b>{payes.length}</b></div>
          <div role="listitem"><span>{t('hp.last')}</span><b>{dernier ? jour(dernier.paye_le ?? dernier.cree_le) : '—'}</b></div>
        </div>

        <section className="hp-carte">
          <h2>{t('hp.history')}</h2>
          {!liste.length ? (
            <p className="small">{t('hp.empty')}</p>
          ) : (
            <ul className="hp-liste">
              {liste.map((p) => (
                <li key={p.id} className={`hp-item hp-${p.statut}`}>
                  <div className="hp-ligne">
                    <div>
                      <strong>{nomPlan(p.plan)}</strong>
                      <span className="small"> · {t('hp.months', { n: p.mois ?? 1 })}</span>
                    </div>
                    <strong className="hp-montant">{fcfa(p.montant_xof)}</strong>
                  </div>
                  <div className="hp-ligne small">
                    <span>{jour(p.paye_le ?? p.cree_le)}</span>
                    <span className={`hp-badge hp-badge-${p.statut}`}>{t(`hp.st.${p.statut}`)}</span>
                  </div>
                  {p.code_promo && <p className="small hp-meta">{t('hp.promo', { code: p.code_promo })}</p>}
                  {p.genius_reference && <p className="small hp-meta">{t('hp.ref', { ref: p.genius_reference })}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="hp-carte hp-aide">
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
