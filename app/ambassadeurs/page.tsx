import Link from 'next/link';
import { SiteNav, SiteFooter } from '@/components/SiteChrome';
import { Logo } from '@/components/Logo';
import '@/app/membre.css';
import '@/app/ambassadeurs.css';

export const metadata = {
  title: 'Programme Ambassadeur · Love Infinity',
  description: 'Deviens Ambassadeur Love Infinity : gagne 50 FCFA par inscription vérifiée et 5 % sur le 1er abonnement.',
};

export default function AmbassadeursPublic() {
  return (
    <div className="lp">
      <SiteNav lang="fr" path="/ambassadeurs" />
      <main className="mb amb-page">
        <section className="amb-hero">
          <div className="amb-wrap">
            <div className="amb-hero-in">
              <div className="amb-hero-top">
                <Logo width={36} blanc />
                <div><b>LOVE INFINITY</b><span>MonWe Infinity LLC</span></div>
              </div>
              <span className="amb-kicker">💘 Programme Ambassadeur rémunéré</span>
              <h1>Gagne de l’argent en <em>partageant l’amour</em> 💰</h1>
              <p>Tu crées du contenu sur TikTok, Instagram, YouTube ou tu animes une communauté ? Rejoins le programme officiel des Ambassadeurs Love Infinity.</p>
              <div className="amb-hero-emojis">✨ 💵 🤝 🌍 🔥</div>
              <div className="amb-hero-cta">
                <Link href="/moi/ambassadeur" className="cta or" style={{ height: 48, paddingInline: 22 }}>Postuler maintenant</Link>
                <a href="/docs/programme-ambassadeur-love-infinity.pdf" download className="cta ghost" style={{ height: 48, paddingInline: 22, background: 'rgba(255,255,255,.14)', color: '#FBF6EE', border: '1px solid rgba(255,255,255,.4)' }}>
                  📄 Guide PDF (Français)
                </a>
                <a href="/docs/programme-ambassadeur-love-infinity-en.pdf" download className="cta ghost" style={{ height: 48, paddingInline: 22, background: 'rgba(255,255,255,.14)', color: '#FBF6EE', border: '1px solid rgba(255,255,255,.4)' }}>
                  📄 PDF Guide (English)
                </a>
              </div>
            </div>
          </div>
        </section>

        <div className="amb-wrap">
          <div className="amb-stats">
            <div className="amb-stat"><b>50 FCFA</b><span>📩 par inscription</span></div>
            <div className="amb-stat"><b>5 %</b><span>💳 sur le 1ᵉʳ abonnement</span></div>
            <div className="amb-stat"><b>2 500 FCFA</b><span>🏦 seuil retrait</span></div>
          </div>

          <section className="amb-section">
            <div className="amb-section-head"><div className="amb-num">1</div><h2>💰 Rémunération</h2></div>
            <div className="amb-card">
              <ul className="amb-points">
                <li><span className="tick">✓</span><span><b>50 FCFA</b> par inscription vérifiée (selfie valide, niveau 2+).</span></li>
                <li><span className="tick">✓</span><span><b>5 % de commission</b> sur le 1ᵉʳ abonnement payé par chaque filleul·e.</span></li>
              </ul>
              <div className="amb-example">
                <span>🧮 <b>250 FCFA</b> sur l’offre Essentiel (5 000 FCFA)</span>
                <span>🧮 <b>450 FCFA</b> sur l’offre Premium (9 000 FCFA)</span>
              </div>
            </div>
          </section>

          <section className="amb-section">
            <div className="amb-section-head"><div className="amb-num">2</div><h2>✅ Conditions d’éligibilité</h2></div>
            <div className="amb-card alt">
              <ul className="amb-points">
                <li><span className="tick">✓</span><span>Être <b>membre vérifié niveau 3</b> (photos, selfie et pièce d’identité).</span></li>
                <li><span className="tick">✓</span><span>Mentionner le <b>caractère partenaire / sponsorisé</b> dans vos publications.</span></li>
                <li><span className="tick">✓</span><span>Programme à <b>un seul niveau</b> — aucun système pyramidal. 🚫</span></li>
              </ul>
            </div>
          </section>

          <section className="amb-section">
            <div className="amb-section-head"><div className="amb-num">3</div><h2>💳 Paiements &amp; retraits</h2></div>
            <div className="amb-card amb-pay">
              <div className="amb-rule">⚠️ Seuil minimum de retrait : 2 500 FCFA</div>
              <div className="amb-zones">
                <div className="amb-zone"><b>🌍 Zone CEDEAO</b><span>Wave · Orange Money · MTN MoMo · Moov Money</span></div>
                <div className="amb-zone"><b>✈️ Hors CEDEAO (Diaspora)</b><span>USDT — réseau TRC20 ou BEP20</span></div>
              </div>
              <ul className="amb-points">
                <li><span className="tick">✓</span><span>Retraits <b>validés manuellement</b> depuis votre Espace Ambassadeur (<code style={{ background: 'var(--creme)', padding: '1px 6px', borderRadius: 5, color: 'var(--prune)', fontFamily: "'Courier New',monospace", fontSize: 12 }}>/moi</code>).</span></li>
              </ul>
            </div>
          </section>

          <section className="amb-section">
            <div className="amb-section-head"><div className="amb-num">4</div><h2>🚀 Comment démarrer ?</h2></div>
            <div className="amb-card start">
              <div className="amb-steps">
                <div className="amb-step"><span className="amb-sn">1</span><p>Complète ta <b>vérification niveau 3</b> sur Love Infinity. 🪪</p></div>
                <div className="amb-step"><span className="amb-sn">2</span><p>Rends-toi sur <code>/ambassadeurs</code> ou <code>/moi/ambassadeur</code> pour postuler. 📝</p></div>
                <div className="amb-step"><span className="amb-sn">3</span><p>Partage ton lien unique <code>?ref=TONCODE</code> et suis tes gains en temps réel. 📊💸</p></div>
              </div>
              <div className="amb-cta">
                <Link href="/moi/ambassadeur" className="cta or" style={{ height: 48 }}>Postuler maintenant</Link>
              </div>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter lang="fr" path="/ambassadeurs" />
    </div>
  );
}
