'use client';
import { useT } from '@/components/I18n';
import { listePays } from '@/lib/pays';
import { ChampVille } from '@/components/ChampVille';
import '@/app/membre.css';

/** Pays et ville du membre, dans le formulaire de profil (enregistré avec le bouton unique). */
export function ModifierLieu({ pays, ville, onPays, onVille }: { pays: string; ville: string; onPays: (v: string) => void; onVille: (v: string) => void }) {
  const t = useT();
  const liste = listePays(t.lang);
  const tous = [...liste.tete, ...liste.reste];
  const nomPays = tous.find((c) => c.code === pays)?.nom ?? pays;
  const resume = [ville.trim(), nomPays].filter(Boolean).join(', ');

  return (
    <details className="ed-acc" open>
      <summary className="ed-sum"><span className="ed-sum-t">{t('ed.place')}</span><span className="ed-sum-v">{resume || t('ed.unset')}</span></summary>
      <label className="small" style={{ fontWeight: 800 }} htmlFor="ed-pays">{t('pf.country')}</label>
      <select id="ed-pays" className="flt-select" value={pays} onChange={(e) => onPays(e.target.value)}>
        {liste.tete.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
        <option disabled>──────────</option>
        {liste.reste.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
      </select>
      <label className="small" style={{ fontWeight: 800 }} htmlFor="ed-ville">{t('pf.city')}</label>
      <div className="champ-num"><ChampVille id="ed-ville" className="" pays={pays} value={ville} onChange={onVille} placeholder={t('pf.cityPh')} /></div>
    </details>
  );
}
