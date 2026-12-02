import Link from 'next/link';
import { SiteNav, SiteFooter } from '@/components/SiteChrome';
import '@/app/membre.css';

export const metadata = {
  title: 'Programme Ambassadeur · Love Infinity',
  description: 'Deviens Ambassadeur Love Infinity : gagne 50 FCFA par inscription vérifiée et 5 % sur le 1er abonnement.',
};

export default function AmbassadeursPublic() {
  return (
    <>
      <SiteNav lang="fr" path="/ambassadeurs" />
      <main className="mb" style={{ paddingTop: 28, paddingBottom: 48 }}>
        <section className="card col" style={{ gap: 12 }}>
          <span className="ref-badge">💼 Programme Ambassadeur · International</span>
          <h1 style={{ fontSize: 26, margin: 0 }}>Gagne en faisant connaître Love Infinity</h1>
          <p className="small">
            Tu crées du contenu sur TikTok, Instagram, YouTube ou tu animes une communauté ? Rejoins le programme officiel des Ambassadeurs Love Infinity.
          </p>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <Link href="/moi/ambassadeur" className="cta">Postuler maintenant</Link>
            <a href="/docs/programme-ambassadeur-love-infinity.pdf" download className="cta ghost">
              📄 Télécharger le guide PDF
            </a>
          </div>
        </section>

        <section className="card col" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 19 }}>1. Rémunération transparente</h2>
          <p className="small">• <b>50 FCFA</b> pour chaque inscription vérifiée (Selfie validé, niveau 2+).</p>
          <p className="small">• <b>5 % de commission</b> sur le 1er abonnement payé par chacun de tes filleuls (ex. 250 FCFA sur Essentiel, 450 FCFA sur Premium).</p>
        </section>

        <section className="card col" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 19 }}>2. Paiements CEDEAO & International</h2>
          <p className="small">• <b>Zone CEDEAO</b> : retrait par Mobile Money (Wave, Orange Money, MTN MoMo, Moov Money).</p>
          <p className="small">• <b>Hors CEDEAO (International / Diaspora)</b> : retrait en <b>USDT (TRC20 ou BEP20)</b>.</p>
          <p className="small">• Seuil minimum de retrait : <b>2 500 FCFA</b>.</p>
        </section>

        <section className="card col" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 19 }}>3. Conditions d’accès</h2>
          <p className="small">• Être membre vérifié <b>niveau 3</b> (photos, selfie et pièce d’identité validés).</p>
          <p className="small">• Mentionner le caractère partenaire / sponsorisé dans tes publications.</p>
          <p className="small">• Programme à 1 seul niveau (aucun système pyramidal).</p>
        </section>
      </main>
      <SiteFooter lang="fr" path="/ambassadeurs" />
    </>
  );
}
