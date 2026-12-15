import Link from 'next/link';
import { SiteNav, SiteFooter } from '@/components/SiteChrome';
import { Logo } from '@/components/Logo';
import { tr, type Lang } from '@/lib/i18n';
import '@/app/membre.css';
import '@/app/ambassadeurs.css';

export function Ambassadeurs({ lang }: { lang: Lang }) {
  const t = tr(lang);
  return (
    <div className="lp">
      <SiteNav lang={lang} path="/ambassadeurs" />
      <main className="mb amb-page">
        <section className="amb-hero">
          <div className="amb-wrap">
            <div className="amb-hero-in">
              <div className="amb-hero-top">
                <Logo width={36} blanc />
                <div><b>loveinfinity</b><span>MonWe Infinity LLC</span></div>
              </div>
              <span className="amb-kicker">{t('💘 Programme Ambassadeur rémunéré', '💘 Paid Ambassador Program')}</span>
              <h1>{t('Gagne de l’argent en ', 'Earn money by ')}<em>{t('partageant l’amour', 'sharing the love')}</em> 💰</h1>
              <p>{t(
                'Tu crées du contenu sur TikTok, Instagram, YouTube ou tu animes une communauté ? Rejoins le programme officiel des Ambassadeurs loveinfinity.',
                'Create content on TikTok, Instagram, YouTube, or run a community? Join the official loveinfinity Ambassador program.'
              )}</p>
              <div className="amb-hero-emojis">✨ 💵 🤝 🌍 🔥</div>
              <div className="amb-hero-cta">
                <Link href="/moi/ambassadeur" className="cta or" style={{ height: 48, paddingInline: 22 }}>{t('Postuler maintenant', 'Apply now')}</Link>
                <a href="/docs/programme-ambassadeur-love-infinity.pdf" download className="cta ghost" style={{ height: 48, paddingInline: 22, background: 'rgba(255,255,255,.14)', color: 'var(--clair)', border: '1px solid rgba(255,255,255,.4)' }}>
                  📄 {t('Guide PDF (Français)', 'Guide PDF (French)')}
                </a>
                <a href="/docs/programme-ambassadeur-love-infinity-en.pdf" download className="cta ghost" style={{ height: 48, paddingInline: 22, background: 'rgba(255,255,255,.14)', color: 'var(--clair)', border: '1px solid rgba(255,255,255,.4)' }}>
                  📄 {t('PDF Guide (Anglais)', 'PDF Guide (English)')}
                </a>
              </div>
            </div>
          </div>
        </section>

        <div className="amb-wrap">
          <div className="amb-stats">
            <div className="amb-stat"><b>50 FCFA</b><span>📩 {t('par inscription', 'per signup')}</span></div>
            <div className="amb-stat"><b>5 %</b><span>💳 {t('sur le 1ᵉʳ abonnement', 'on the 1st subscription')}</span></div>
            <div className="amb-stat"><b>2 500 FCFA</b><span>🏦 {t('seuil retrait', 'withdrawal threshold')}</span></div>
          </div>

          <section className="amb-section">
            <div className="amb-section-head"><div className="amb-num">1</div><h2>💰 {t('Rémunération', 'Compensation')}</h2></div>
            <div className="amb-card">
              <ul className="amb-points">
                <li><span className="tick">✓</span><span><b>50 FCFA</b> {t('par inscription vérifiée (selfie valide, niveau 2+).', 'for every verified signup (valid selfie, level 2+).')}</span></li>
                <li><span className="tick">✓</span><span><b>{t('5 % de commission', '5% commission')}</b> {t('sur le 1ᵉʳ abonnement payé par chaque filleul·e.', 'on the 1st paid subscription of each referral.')}</span></li>
              </ul>
              <div className="amb-example">
                <span>🧮 <b>250 FCFA</b> {t('sur l’offre Essentiel (5 000 FCFA)', 'on the Essential plan (5,000 FCFA)')}</span>
                <span>🧮 <b>450 FCFA</b> {t('sur l’offre Premium (9 000 FCFA)', 'on the Premium plan (9,000 FCFA)')}</span>
              </div>
            </div>
          </section>

          <section className="amb-section">
            <div className="amb-section-head"><div className="amb-num">2</div><h2>✅ {t('Conditions d’éligibilité', 'Eligibility requirements')}</h2></div>
            <div className="amb-card alt">
              <ul className="amb-points">
                <li><span className="tick">✓</span><span>{t('Être ', 'Be a ')}<b>{t('membre vérifié niveau 3', 'level 3 verified member')}</b> {t('(photos, selfie et pièce d’identité).', '(photos, selfie and ID document).')}</span></li>
                <li><span className="tick">✓</span><span>{t('Mentionner le ', 'Disclose the ')}<b>{t('caractère partenaire / sponsorisé', 'partner / sponsored nature')}</b> {t('dans vos publications.', 'in your posts.')}</span></li>
                <li><span className="tick">✓</span><span>{t('Programme à ', 'This is a ')}<b>{t('un seul niveau', 'single-tier program')}</b> {t('— aucun système pyramidal. 🚫', '— no pyramid scheme. 🚫')}</span></li>
              </ul>
            </div>
          </section>

          <section className="amb-section">
            <div className="amb-section-head"><div className="amb-num">3</div><h2>💳 {t('Paiements & retraits', 'Payments & withdrawals')}</h2></div>
            <div className="amb-card amb-pay">
              <div className="amb-rule">⚠️ {t('Seuil minimum de retrait : 2 500 FCFA', 'Minimum withdrawal threshold: 2,500 FCFA')}</div>
              <div className="amb-zones">
                <div className="amb-zone"><b>🌍 {t('Zone CEDEAO', 'ECOWAS zone')}</b><span>Wave · Orange Money · MTN MoMo · Moov Money</span></div>
                <div className="amb-zone"><b>✈️ {t('Hors CEDEAO (Diaspora)', 'Outside ECOWAS (Diaspora)')}</b><span>USDT — {t('réseau TRC20 ou BEP20', 'TRC20 or BEP20 network')}</span></div>
              </div>
              <ul className="amb-points">
                <li><span className="tick">✓</span><span>{t('Retraits ', 'Withdrawals ')}<b>{t('validés manuellement', 'manually approved')}</b> {t('depuis votre Espace Ambassadeur (', 'from your Ambassador space (')}<code style={{ background: 'var(--creme)', padding: '1px 6px', borderRadius: 5, color: 'var(--prune)', fontFamily: "'Courier New',monospace", fontSize: 12 }}>/moi</code>).</span></li>
              </ul>
            </div>
          </section>

          <section className="amb-section">
            <div className="amb-section-head"><div className="amb-num">4</div><h2>🚀 {t('Comment démarrer ?', 'How to get started?')}</h2></div>
            <div className="amb-card start">
              <div className="amb-steps">
                <div className="amb-step"><span className="amb-sn">1</span><p>{t('Complète ta ', 'Complete your ')}<b>{t('vérification niveau 3', 'level 3 verification')}</b> {t('sur loveinfinity. 🪪', 'on loveinfinity. 🪪')}</p></div>
                <div className="amb-step"><span className="amb-sn">2</span><p>{t('Rends-toi sur ', 'Go to ')}<code>/ambassadeurs</code> {t('ou', 'or')} <code>/moi/ambassadeur</code> {t('pour postuler. 📝', 'to apply. 📝')}</p></div>
                <div className="amb-step"><span className="amb-sn">3</span><p>{t('Partage ton lien unique ', 'Share your unique link ')}<code>?ref=TONCODE</code> {t('et suis tes gains en temps réel. 📊💸', 'and track your earnings in real time. 📊💸')}</p></div>
              </div>
              <div className="amb-cta">
                <Link href="/moi/ambassadeur" className="cta or" style={{ height: 48 }}>{t('Postuler maintenant', 'Apply now')}</Link>
              </div>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} path="/ambassadeurs" />
    </div>
  );
}
