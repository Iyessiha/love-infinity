'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';

export type EtatCadeau = { jour: boolean; disponible: boolean; actifJusqua: string | null };

/** Carte « Joyeux anniversaire » de /moi : le membre active lui-même son Boost de 2 h offert (jour J ou J+1). */
export function CadeauAnniversaire({ prenom, etat }: { prenom?: string | null; etat: EtatCadeau }) {
  const t = useT();
  const router = useRouter();
  const [envoi, setEnvoi] = useState(false);
  const [err, setErr] = useState<string>();
  const [fin, setFin] = useState<string | null>(etat.actifJusqua);

  if (!etat.jour) return null;
  const actif = fin && new Date(fin) > new Date();

  async function activer() {
    setEnvoi(true); setErr(undefined);
    const { data, error } = await supabaseBrowser().rpc('boost_anniversaire');
    setEnvoi(false);
    if (error) {
      // Déjà utilisé entre-temps (autre onglet) : on rafraîchit plutôt que d'afficher une erreur.
      if (String(error.message).includes('deja_offert')) { router.refresh(); return; }
      return setErr(t('anniv.err'));
    }
    setFin(typeof data === 'string' ? data : new Date(Date.now() + 2 * 3600 * 1000).toISOString());
    router.refresh();
  }

  return (
    <section className="card col" aria-label={t('anniv.t', { name: prenom ? ` ${prenom}` : '' })} style={{ gap: 10, border: '2px solid #F7B042', background: 'linear-gradient(160deg,#FFF6EC,#FFFFFF)' }}>
      <span className="ref-badge">🎂 {t('anniv.badge')}</span>
      <h2 style={{ fontSize: 19 }}>{t('anniv.t', { name: prenom ? ` ${prenom}` : '' })}</h2>
      <p className="small" style={{ margin: 0 }}>{t('anniv.p')}</p>
      {actif ? (
        <p className="small" style={{ margin: 0, fontWeight: 800, color: 'var(--ok)' }}>{t('anniv.actif', { time: t.time(fin!) })}</p>
      ) : etat.disponible ? (
        <button type="button" className="cta or" style={{ height: 50, fontSize: 16 }} disabled={envoi} onClick={activer}>{t('anniv.go')}</button>
      ) : (
        <p className="small" style={{ margin: 0 }}>{t('anniv.deja')}</p>
      )}
      {err && <div className="erreur" role="alert">{err}</div>}
    </section>
  );
}
