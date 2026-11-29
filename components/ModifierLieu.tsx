'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { listePays } from '@/lib/pays';
import { villesPays } from '@/lib/villes';
import '@/app/membre.css';

/** Pays et ville du membre : modifiables à tout moment (déménagement, diaspora). */
export function ModifierLieu({ userId, pays: p0, ville: v0 }: { userId: string; pays: string; ville: string }) {
  const t = useT();
  const router = useRouter();
  const [pays, setPays] = useState(p0);
  const [ville, setVille] = useState(v0);
  const [etat, setEtat] = useState<'' | 'envoi' | 'ok' | 'err'>('');
  const liste = listePays(t.lang);
  const change = pays !== p0 || ville.trim() !== v0;

  async function enregistrer() {
    if (ville.trim().length < 2) return setEtat('err');
    setEtat('envoi');
    const { error } = await supabaseBrowser().from('profiles').update({ pays, ville: ville.trim() }).eq('id', userId);
    if (error) return setEtat('err');
    setEtat('ok');
    router.refresh();
  }

  return (
    <section className="flt-bloc" aria-label={t('ed.place')} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <b style={{ fontFamily: "'Playfair Display',Georgia,serif", fontSize: 18, color: 'var(--prune)' }}>{t('ed.place')}</b>
      <label className="small" style={{ fontWeight: 800 }} htmlFor="ed-pays">{t('pf.country')}</label>
      <select id="ed-pays" className="flt-select" value={pays} onChange={(e) => { setPays(e.target.value); setEtat(''); }}>
        {liste.tete.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
        <option disabled>──────────</option>
        {liste.reste.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
      </select>
      <label className="small" style={{ fontWeight: 800 }} htmlFor="ed-ville">{t('pf.city')}</label>
      <div className="champ-num"><input id="ed-ville" list="villes-suggestions-ed" value={ville} maxLength={60} onChange={(e) => { setVille(e.target.value); setEtat(''); }} placeholder={t('pf.cityPh')} /></div>
      <datalist id="villes-suggestions-ed">{villesPays(pays).map((v) => <option key={v} value={v} />)}</datalist>
      <button type="button" className="cta" style={{ height: 46 }} disabled={!change || etat === 'envoi'} onClick={enregistrer}>{etat === 'envoi' ? t('c.saving') : t('ed.placeSave')}</button>
      {etat === 'ok' && <span className="small" role="status" style={{ color: '#1F6B41', fontWeight: 700 }}>{t('ed.placeOk')}</span>}
      {etat === 'err' && <span className="small" role="alert" style={{ color: '#B3261E', fontWeight: 700 }}>{t('c.actionErr')}</span>}
    </section>
  );
}
