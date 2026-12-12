'use client';
import { useEffect, useState } from 'react';
import { COOKIE_THEME, THEME_DEFAUT, COULEUR_BARRE, type Theme } from '@/lib/theme';

function Lune() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}
function Soleil() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

/**
 * Réglage Jour / Soir : bascule le thème immédiatement (attribut data-theme sur <html>),
 * mémorise le choix dans un cookie (lu par le script inline avant chaque rendu) et adapte
 * la couleur de la barre du navigateur.
 */
export function ThemeSwitch({ compact = false, labels = { soir: 'Mode soir', jour: 'Mode jour', groupe: 'Thème d’affichage' } }: {
  compact?: boolean;
  labels?: { soir: string; jour: string; groupe: string };
}) {
  const [theme, setTheme] = useState<Theme>(THEME_DEFAUT);
  useEffect(() => {
    const courant = document.documentElement.getAttribute('data-theme');
    setTheme(courant === 'jour' ? 'jour' : 'soir');
  }, []);
  function choisir(t: Theme) {
    if (t === theme) return;
    setTheme(t);
    document.documentElement.setAttribute('data-theme', t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', COULEUR_BARRE[t]);
    try { document.cookie = `${COOKIE_THEME}=${t}; path=/; max-age=31536000; samesite=lax`; } catch { /* cookies bloqués */ }
  }
  return (
    <div className={`themesw${compact ? ' compact' : ''}`} role="group" aria-label={labels.groupe}>
      <button type="button" className={theme === 'soir' ? 'on' : ''} aria-pressed={theme === 'soir'} title={labels.soir}
        aria-label={labels.soir} onClick={() => choisir('soir')}><Lune /></button>
      <button type="button" className={theme === 'jour' ? 'on' : ''} aria-pressed={theme === 'jour'} title={labels.jour}
        aria-label={labels.jour} onClick={() => choisir('jour')}><Soleil /></button>
    </div>
  );
}
