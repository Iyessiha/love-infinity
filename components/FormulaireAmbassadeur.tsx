'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { listePays } from '@/lib/pays';
import { AUDIENCES, CEDEAO, PAIEMENTS_CEDEAO, PAIEMENTS_INTL, PLATEFORMES } from '@/lib/ambassadeur';

export function FormulaireAmbassadeur({ statutInitial, niveau }: { statutInitial: string; niveau: number }) {
  const router = useRouter();
  const [pays, setPays] = useState('CI');
  const { tete: PAYS_PRIORITAIRES, reste: PAYS_RESTE } = listePays('fr');
  const estCedeao = CEDEAO.has(pays);
  const optionsPaiement = estCedeao ? PAIEMENTS_CEDEAO : PAIEMENTS_INTL;
  const [plateforme, setPlateforme] = useState('TikTok');
  const [reseau, setReseau] = useState('');
  const [audience, setAudience] = useState('1 000 – 10 000');
  const [moyen, setMoyen] = useState('Wave');
  const [tel, setTel] = useState('');
  const [motivation, setMotivation] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [err, setErr] = useState<string>();
  const [ok, setOk] = useState(statutInitial === 'en_attente' || statutInitial === 'actif');
  const dejaActif = statutInitial === 'actif';

  function changerPays(code: string) {
    setPays(code);
    setMoyen(CEDEAO.has(code) ? 'Wave' : 'USDT (TRC20)');
  }

  async function soumettre(e: React.FormEvent) {
    e.preventDefault();
    if (envoi) return;
    setEnvoi(true); setErr(undefined);
    try {
      const r = await fetch('/api/ambassadeur', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'demander',
          pays,
          plateforme,
          reseau_social: reseau,
          audience,
          moyen_paiement: moyen,
          telephone_momo: tel,
          motivation,
        }),
      });
      const j = await r.json();
      if (!j.ok) setErr(j.message ?? 'Impossible d’envoyer ta candidature.');
      else { setOk(true); router.refresh(); }
    } catch { setErr('Erreur réseau.'); } finally { setEnvoi(false); }
  }

  if (niveau < 3 && statutInitial === 'aucun') {
    return (
      <section className="card col" style={{ gap: 12 }}>
        <span className="ref-badge">🔒 Vérification requise</span>
        <h2 style={{ fontSize: 19 }}>Complète toutes tes vérifications (niveau 3)</h2>
        <p className="small">Pour garantir la sécurité du programme, seuls les membres entièrement vérifiés (photos, selfie et pièce d’identité) peuvent devenir Ambassadeurs rémunérés.</p>
      </section>
    );
  }

  if (ok) {
    return (
      <section className="card col" style={{ gap: 12 }}>
        <span className="ref-badge">{dejaActif ? '💼 Ambassadeur rémunéré actif' : '⏳ Candidature en cours d’examen'}</span>
        <h2 style={{ fontSize: 19 }}>{dejaActif ? 'Tu es Ambassadeur Love Infinity' : 'Merci pour ta candidature !'}</h2>
        <p className="small">{dejaActif
          ? 'Suis tes gains et demande tes retraits depuis ton espace (« Mon compte »). Chaque inscription vérifiée par tes filleuls te rapporte 50 FCFA, plus 5 % sur leur 1er abonnement.'
          : 'Notre équipe vérifie ton profil et ton canal. Tu recevras une notification dès que ton Espace Ambassadeur sera activé.'}</p>
      </section>
    );
  }

  return (
    <form onSubmit={soumettre} className="card col" style={{ gap: 14 }}>
      <div>
        <label className="lib" htmlFor="amb-pays">Pays de résidence / Nationalité</label>
        <select id="amb-pays" className="zone" value={pays} onChange={(e) => changerPays(e.target.value)}>
          <optgroup label="★">{PAYS_PRIORITAIRES.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}</optgroup>
          <optgroup label="A–Z">{PAYS_RESTE.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}</optgroup>
        </select>
      </div>

      <div className="rang">
        <div>
          <label className="lib" htmlFor="amb-plat">Plateforme principale</label>
          <select id="amb-plat" className="zone" value={plateforme} onChange={(e) => setPlateforme(e.target.value)}>
            {PLATEFORMES.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>
        <div>
          <label className="lib" htmlFor="amb-aud">Audience estimée</label>
          <select id="amb-aud" className="zone" value={audience} onChange={(e) => setAudience(e.target.value)}>
            {AUDIENCES.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="lib" htmlFor="amb-res">Lien ou @pseudo sur cette plateforme</label>
        <input id="amb-res" type="text" className="zone" required value={reseau} onChange={(e) => setReseau(e.target.value)} placeholder="Ex. @fatou_lifestyle ou https://..." />
      </div>

      <div className="rang">
        <div>
          <label className="lib" htmlFor="amb-moy">Moyen de paiement ({estCedeao ? 'CEDEAO' : 'Hors CEDEAO · USDT'})</label>
          <select id="amb-moy" className="zone" value={moyen} onChange={(e) => setMoyen(e.target.value)}>
            {optionsPaiement.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>
        <div>
          <label className="lib" htmlFor="amb-tel">{estCedeao ? 'Numéro Mobile Money' : 'Adresse wallet USDT'}</label>
          <input id="amb-tel" type="text" className="zone" required value={tel} onChange={(e) => setTel(e.target.value)} placeholder={estCedeao ? 'Ex. +225 07...' : 'Adresse USDT (TRC20 / BEP20)'} />
        </div>
      </div>

      <div>
        <label className="lib" htmlFor="amb-mot">Comment comptes-tu promouvoir Love Infinity ? (optionnel)</label>
        <textarea id="amb-mot" className="zone" rows={3} maxLength={200} value={motivation} onChange={(e) => setMotivation(e.target.value)} placeholder="Ex. Vidéos courtes, stories, recommandation à ma communauté..." />
      </div>

      {err && <p className="small" style={{ color: '#b42318', fontWeight: 700 }} role="alert">{err}</p>}
      <button type="submit" className="cta" disabled={envoi}>{envoi ? 'Envoi…' : 'Envoyer ma candidature'}</button>
    </form>
  );
}
