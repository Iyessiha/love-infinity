import Link from 'next/link';
import { APERCUS, html, type Dest } from '@/lib/email';
import { requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

type SP = { type?: string; lang?: string; mobile?: string };

/** Aperçu réel des emails envoyés aux membres (même modèle HTML que Resend), pour vérifier la mise en forme. */
export default async function ApercuEmails({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const lang: Dest['lang'] = sp.lang === 'en' ? 'en' : 'fr';
  const mobile = sp.mobile === '1';
  const courant = APERCUS.find((x) => x.cle === sp.type) ?? APERCUS[0];
  const a: Dest = { email: 'apercu@loveinfinity.app', prenom: 'Awa', lang };
  const mail = courant.mail(a);
  const src = html({ ...mail, to: a.email });

  const lien = (surcharge: Partial<SP>) => {
    const q = new URLSearchParams({ type: courant.cle, lang, ...(mobile ? { mobile: '1' } : {}) , ...Object.fromEntries(Object.entries(surcharge).map(([k, v]) => [k, String(v)])) });
    return `/admin/emails?${q.toString()}`;
  };

  return (
    <>
      <header>
        <h1>Emails</h1>
        <p className="lede">Aperçu du rendu réel (même modèle HTML que celui envoyé par Resend). Les liens et boutons pointent vers le site de production.</p>
      </header>

      <section className="adm-card" aria-label="Choix de l'email" style={{ marginBottom: 16 }}>
        <div className="adm-row" style={{ gap: 8 }}>
          {APERCUS.map((x) => (
            <Link key={x.cle} href={lien({ type: x.cle })} className={`adm-btn sm${x.cle === courant.cle ? '' : ' ghost'}`}>{x.nom}</Link>
          ))}
        </div>
        <div className="adm-row" style={{ marginTop: 12, gap: 8 }}>
          <span className="muted">Langue :</span>
          <Link href={lien({ lang: 'fr' })} className={`adm-btn sm${lang === 'fr' ? '' : ' ghost'}`}>Français</Link>
          <Link href={lien({ lang: 'en' })} className={`adm-btn sm${lang === 'en' ? '' : ' ghost'}`}>English</Link>
          <span className="muted" style={{ marginLeft: 12 }}>Largeur :</span>
          <Link href={lien({ mobile: '0' })} className={`adm-btn sm${!mobile ? '' : ' ghost'}`}>Bureau (560 px)</Link>
          <Link href={lien({ mobile: '1' })} className={`adm-btn sm${mobile ? '' : ' ghost'}`}>Mobile (375 px)</Link>
        </div>
      </section>

      <section className="adm-card" aria-label="Rendu" style={{ padding: 12 }}>
        <div style={{ marginBottom: 10 }} className="adm-row">
          <span className="adm-pill good">Objet</span>
          <b>{mail.sujet}</b>
        </div>
        <iframe
          title={`Aperçu de l'email ${courant.nom}`}
          srcDoc={src}
          sandbox=""
          style={{ width: mobile ? 375 : '100%', maxWidth: '100%', height: 1100, border: '1px solid #E6D6CC', borderRadius: 12, background: '#F3EBE3', display: 'block', margin: '0 auto' }}
        />
      </section>
    </>
  );
}
