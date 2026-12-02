import Link from 'next/link';
import { SiteNav, SiteFooter } from '@/components/SiteChrome';

export const metadata = {
  title: 'Programme Ambassadeur · Love Infinity',
  description: 'Deviens Ambassadeur Love Infinity : gagne 50 FCFA par inscription vérifiée et 5 % sur le 1er abonnement.',
};

export default function AmbassadeursPublic() {
  return (
    <div className="site">
      <SiteNav lang="fr" path="/ambassadeurs" />

      <main>
        <section className="band" style={{ paddingTop: 48, paddingBottom: 48 }}>
          <div className="wrap" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32, alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <span className="pill" style={{ alignSelf: 'flex-start' }}>💼 Programme Ambassadeur · International</span>
              <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', lineHeight: 1.12, margin: 0, color: '#4A0E2E' }}>
                Gagne en faisant connaître Love Infinity
              </h1>
              <p className="lede" style={{ margin: 0 }}>
                Tu crées du contenu sur TikTok, Instagram, YouTube ou tu animes une communauté ? Rejoins le programme officiel des Ambassadeurs et sois rémunéré(e) pour chaque vrai membre vérifié.
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
                <Link href="/moi/ambassadeur" className="cta">Postuler maintenant</Link>
                <a href="/docs/programme-ambassadeur-love-infinity.pdf" download className="cta ghost">
                  📄 Télécharger le guide PDF
                </a>
              </div>
            </div>

            <div className="card" style={{ padding: 28, background: 'linear-gradient(145deg, #fffaf5 0%, #fff 60%, #fdf2e9 100%)', border: '1px solid rgba(232,135,58,.3)', borderRadius: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: 18, color: '#4A0E2E' }}>Barème transparent</b>
                <span className="pill">Seuil : 2 500 FCFA</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ padding: 14, borderRadius: 16, background: 'rgba(74,14,46,.05)' }}>
                  <div style={{ fontSize: 24, fontWeight: 900, color: '#4A0E2E' }}>50 FCFA</div>
                  <div className="small">par inscription vérifiée (Selfie)</div>
                </div>
                <div style={{ padding: 14, borderRadius: 16, background: 'rgba(232,135,58,.12)' }}>
                  <div style={{ fontSize: 24, fontWeight: 900, color: '#8a3d0a' }}>5 %</div>
                  <div className="small">sur le 1er abonnement payé</div>
                </div>
              </div>
              <p className="small" style={{ margin: 0 }}>
                Paiements par <b>Mobile Money</b> (Wave, Orange, MTN, Moov) en zone CEDEAO, et en <b>USDT (TRC20 / BEP20)</b> pour le reste du monde.
              </p>
            </div>
          </div>
        </section>

        <section className="band alt" style={{ paddingTop: 48, paddingBottom: 48 }}>
          <div className="wrap">
            <h2 style={{ fontSize: 26, marginBottom: 24, color: '#4A0E2E' }}>Comment ça fonctionne ?</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
              <article className="card" style={{ padding: 22 }}>
                <b style={{ fontSize: 17, color: '#4A0E2E' }}>1. Profil vérifié niveau 3</b>
                <p className="small" style={{ marginTop: 8 }}>Complète tes photos, ton selfie vidéo et ta pièce d’identité pour garantir la confiance.</p>
              </article>
              <article className="card" style={{ padding: 22 }}>
                <b style={{ fontSize: 17, color: '#4A0E2E' }}>2. Partage ton lien unique</b>
                <p className="small" style={{ marginTop: 8 }}>Une fois validé(e), diffuse ton lien <code>?ref=TONCODE</code> sur tes réseaux avec mention partenaire.</p>
              </article>
              <article className="card" style={{ padding: 22 }}>
                <b style={{ fontSize: 17, color: '#4A0E2E' }}>3. Encaisse tes gains</b>
                <p className="small" style={{ marginTop: 8 }}>Suis tes inscrits en temps réel dans ton espace et demande un retrait dès 2 500 FCFA.</p>
              </article>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter lang="fr" path="/ambassadeurs" />
    </div>
  );
}
