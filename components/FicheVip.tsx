'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FicheProfil } from '@/components/FicheProfil';
import { EcranMatch, FeuilleMessage, type Carte } from '@/components/Pile';
import { usePresenceEnLigne } from '@/components/PresenceApp';
import { useT } from '@/components/I18n';

/** Fiche complète d'un profil de la Sélection VIP : même fiche que dans Découvrir, avec les mêmes actions et présence temps réel. */
export function FicheVip({ c, moi, peutEcrire }: { c: Carte; moi: { prenom: string; photo: string | null; interets?: string[]; langues?: string[] }; peutEcrire: boolean }) {
  const router = useRouter();
  const t = useT();
  const presences = usePresenceEnLigne();
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string>();
  const [ecrire, setEcrire] = useState(false);
  const [initialNote, setInitialNote] = useState<string>();
  const [match, setMatch] = useState<{ id: string | null }>();
  const retour = () => { router.push('/vip'); router.refresh(); };
  const enLigne = c.presence_visible !== false && (presences.has(c.id) || Boolean(c.en_ligne));

  async function agir(action: 'like' | 'pass', note?: string): Promise<boolean> {
    if (envoi) return false;
    setEnvoi(true); setErreur(undefined);
    try {
      const r = await fetch('/api/swipe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: c.id, action, note }) });
      if (r.status === 401) { router.push('/connexion'); return false; }
      const j = await r.json();
      if (!j.ok) { setErreur(j.message ?? t('c.actionErr')); return false; }
      if (j.match) { setEcrire(false); setMatch({ id: j.matchId ?? null }); } else retour();
      return true;
    } catch { setErreur(t('c.netErr')); return false; } finally { setEnvoi(false); }
  }

  return (
    <>
      <FicheProfil
        voyeurPremium
        c={c}
        enLigne={enLigne}
        commun={{ interets: moi.interets, langues: moi.langues }}
        occupe={envoi}
        onClose={() => router.push('/vip')}
        onPass={() => agir('pass')}
        onLike={() => agir('like')}
        onMessage={() => { setInitialNote(undefined); setEcrire(true); }}
        onReagirElement={(prefill) => { setInitialNote(prefill); setEcrire(true); }}
        onSignale={retour}
      />
      {erreur && !ecrire && <div className="erreur" role="alert" style={{ position: 'fixed', left: 16, right: 16, bottom: 'calc(108px + env(safe-area-inset-bottom))', maxWidth: 448, margin: '0 auto', zIndex: 80 }}>{erreur}</div>}
      {ecrire && <FeuilleMessage c={c} peutEcrire={peutEcrire} envoi={envoi} erreur={erreur} initialTexte={initialNote} onClose={() => { setEcrire(false); setInitialNote(undefined); }} onEnvoyer={(n) => agir('like', n)} />}
      {match && <EcranMatch c={c} moi={moi} matchId={match.id} onClose={retour} />}
    </>
  );
}
