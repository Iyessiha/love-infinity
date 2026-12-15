'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export type AmbassadeurInfo = {
  statut: 'aucun' | 'en_attente' | 'actif' | 'refuse' | 'suspendu';
  inscrits: number;
  abonnements: number;
  totalXof: number;
  retireXof: number;
  disponibleXof: number;
  telephoneMomo?: string;
};

export function CarteAmbassadeur({ info, niveau }: { info: AmbassadeurInfo; niveau: number }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [reseau, setReseau] = useState('');
  const [tel, setTel] = useState(info.telephoneMomo ?? '');
  const [envoi, setEnvoi] = useState(false);
  const [msg, setMsg] = useState<string>();
  const [err, setErr] = useState<string>();

  async function postuler(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true); setErr(undefined); setMsg(undefined);
    try {
      const r = await fetch('/api/ambassadeur', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'demander', reseau_social: reseau, telephone_momo: tel }),
      });
      const j = await r.json();
      if (!j.ok) setErr(j.message ?? 'Erreur');
      else { setMsg('Demande envoyée ! L’équipe va l’examiner.'); setOuvert(false); router.refresh(); }
    } catch { setErr('Erreur réseau.'); } finally { setEnvoi(false); }
  }

  async function retirer() {
    setEnvoi(true); setErr(undefined); setMsg(undefined);
    try {
      const r = await fetch('/api/ambassadeur', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'retirer', telephone_momo: tel || info.telephoneMomo }),
      });
      const j = await r.json();
      if (!j.ok) setErr(j.message ?? 'Erreur');
      else { setMsg(`Demande de retrait de ${j.montant} FCFA enregistrée !`); router.refresh(); }
    } catch { setErr('Erreur réseau.'); } finally { setEnvoi(false); }
  }

  if (info.statut === 'actif') {
    return (
      <section className="card ref-carte" aria-label="Espace Ambassadeur">
        <div className="ref-haut">
          <span className="ref-badge">💼 Ambassadeur rémunéré</span>
          <strong>50 FCFA / inscrit vérifié + 5 % sur le 1er abonnement</strong>
          <p className="small">Seuil de retrait : 2 500 FCFA via Mobile Money.</p>
        </div>
        <div className="ref-stats" style={{ flexWrap: 'wrap' }}>
          <span><b>{info.inscrits}</b> vérifiés</span>
          <span><b>{info.abonnements}</b> 1ers abos</span>
          <span><b>{info.totalXof.toLocaleString('fr-FR')} FCFA</b> gagnés</span>
          <span><b>{info.disponibleXof.toLocaleString('fr-FR')} FCFA</b> disponibles</span>
        </div>
        <button
          type="button"
          className="cta"
          disabled={envoi || info.disponibleXof < 2500}
          onClick={retirer}
        >
          {info.disponibleXof >= 2500
            ? `Demander un retrait (${info.disponibleXof.toLocaleString('fr-FR')} FCFA)`
            : `Retrait dès 2 500 FCFA (${info.disponibleXof} / 2 500)`}
        </button>
        {msg && <p className="small" style={{ color: 'var(--ok)', fontWeight: 700 }} role="status">{msg}</p>}
        {err && <p className="small" style={{ color: '#b42318', fontWeight: 700 }} role="alert">{err}</p>}
      </section>
    );
  }

  return (
    <section className="card ref-carte" aria-label="Devenir Ambassadeur rémunéré">
      <div className="ref-haut">
        <span className="ref-badge">💼 Programme Ambassadeur</span>
        <strong>Devenir Ambassadeur rémunéré</strong>
        <p className="small">Gagne 50 FCFA par inscription vérifiée (Selfie) + 5 % sur le 1er abonnement de tes filleuls.</p>
      </div>
      {info.statut === 'en_attente' ? (
        <p className="small" style={{ fontWeight: 700, color: '#8a3d0a' }}>⏳ Ta demande est en cours d’examen par l’équipe.</p>
      ) : (
        <Link href="/moi/ambassadeur" className="cta ghost">
          Devenir Ambassadeur rémunéré
        </Link>
      )}
      {msg && <p className="small" style={{ color: 'var(--ok)', fontWeight: 700 }} role="status">{msg}</p>}
      {err && <p className="small" style={{ color: '#b42318', fontWeight: 700 }} role="alert">{err}</p>}
    </section>
  );
}
