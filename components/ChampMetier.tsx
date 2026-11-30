'use client';
import { useState } from 'react';
import { PROFESSIONS } from '@/lib/profile';
import { useT } from '@/components/I18n';

/** Profession : liste de métiers courants (+ « Autre » en texte libre) pour harmoniser les saisies. */
export function ChampMetier({ id, value, onChange, className = 'in' }: { id: string; value: string; onChange: (v: string) => void; className?: string }) {
  const t = useT();
  const connue = (PROFESSIONS as readonly string[]).includes(value) && value !== 'Autre';
  const [autre, setAutre] = useState(!connue ? value : '');
  const selection = connue ? value : value ? 'Autre' : '';

  function surSelect(v: string) {
    onChange(v === 'Autre' ? autre : v);
  }
  function surAutre(v: string) {
    setAutre(v);
    onChange(v);
  }

  return (
    <>
      <select id={id} className={className} value={selection} onChange={(e) => surSelect(e.target.value)}>
        <option value="">{t('pf.choose')}</option>
        {PROFESSIONS.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}
      </select>
      {selection === 'Autre' && (
        <input className={className} style={{ marginTop: 8 }} value={autre} onChange={(e) => surAutre(e.target.value)} placeholder={t('pf.jobOtherPh')} maxLength={80} aria-label={t('ed.job')} />
      )}
    </>
  );
}
