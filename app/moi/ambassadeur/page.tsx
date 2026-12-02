import Link from 'next/link';
import { ChevronLeft } from '@/components/Icons';
import { requireComplet } from '@/lib/auth';
import { FormulaireAmbassadeur } from '@/components/FormulaireAmbassadeur';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

export default async function PageAmbassadeur() {
  const { supabase, user } = await requireComplet();
  const { data: p } = await supabase.from('profiles').select('verification_level').eq('id', user.id).maybeSingle();
  const niveau = p?.verification_level ?? 0;
  let statut = 'aucun';
  try {
    const { data } = await supabase.from('ambassadeurs').select('statut').eq('user_id', user.id).maybeSingle();
    if (data?.statut) statut = data.statut;
  } catch { /* 0051 non encore appliquée */ }

  return (
    <main className="mb">
      <header className="mb-top">
        <Link className="mb-ico" href="/moi" aria-label="Retour"><ChevronLeft /></Link>
        <h1>Programme Ambassadeur</h1>
      </header>

      <section className="card col" style={{ gap: 8 }}>
        <span className="ref-badge">💼 Partenariat rémunéré · International</span>
        <h2 style={{ fontSize: 19 }}>Gagne de l’argent en faisant connaître Love Infinity</h2>
        <p className="small">• <b>50 FCFA</b> pour chaque inscription vérifiée (Selfie validé).</p>
        <p className="small">• <b>5 %</b> sur le 1er abonnement payé par chacun de tes filleuls.</p>
        <p className="small">• Retrait dès <b>2 500 FCFA</b> via Mobile Money (CEDEAO) ou <b>USDT</b> (Hors CEDEAO).</p>
        <a href="/docs/programme-ambassadeur-love-infinity.pdf" download className="cta ghost" style={{ alignSelf: 'flex-start', height: 38, fontSize: 13 }}>
          📄 Télécharger le guide PDF
        </a>
      </section>

      <FormulaireAmbassadeur statutInitial={statut} niveau={niveau} />
    </main>
  );
}
