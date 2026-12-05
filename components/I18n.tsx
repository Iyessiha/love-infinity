'use client';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Lang } from '@/lib/i18n';
import { COOKIE_LANG, makeT, type T } from '@/lib/dict';

const Ctx = createContext<T>(makeT('fr'));
/** Événement fenêtre : la langue vient de changer (LangSwitch) — les composants hors page se resynchronisent. */
export const EVT_LANG = 'li-lang';

export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = useMemo(() => makeT(lang), [lang]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <Ctx.Provider value={t}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);

/** Sélecteur de langue : mémorise le choix puis recharge la page dans la nouvelle langue. */
export function LangSwitch({ className = '' }: { className?: string }) {
  const t = useT();
  const router = useRouter();
  function choisir(l: Lang) {
    if (l === t.lang) return;
    try { document.cookie = `${COOKIE_LANG}=${l}; path=/; max-age=31536000; samesite=lax`; } catch { /* cookies bloqués */ }
    window.dispatchEvent(new Event(EVT_LANG));
    router.refresh();
  }
  return (
    <div className={`langsw ${className}`} role="group" aria-label={t('lang.label')}>
      {(['fr', 'en'] as const).map((l) => (
        <button key={l} type="button" className={t.lang === l ? 'on' : ''} aria-pressed={t.lang === l} lang={l} onClick={() => choisir(l)}>{l === 'fr' ? 'Français' : 'English'}</button>
      ))}
    </div>
  );
}

/**
 * Langue des composants montés à la racine du layout (hors des pages, donc hors `I18nProvider`) : lue dans le cookie
 * côté client — la même source que le serveur — puis le navigateur, sinon français. S'utilise une seule fois, dans `app/layout.tsx`.
 */
export function LangRacine({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('fr');
  useEffect(() => {
    const lire = () => {
      const m = document.cookie.match(/(?:^|;\s*)li_lang=(fr|en)/);
      setLang(m ? (m[1] as Lang) : /^\s*en\b/i.test(navigator.language) ? 'en' : 'fr');
    };
    lire();
    window.addEventListener(EVT_LANG, lire);
    window.addEventListener('focus', lire);
    return () => { window.removeEventListener(EVT_LANG, lire); window.removeEventListener('focus', lire); };
  }, []);
  return <I18nProvider lang={lang}>{children}</I18nProvider>;
}
