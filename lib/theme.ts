/** Thème d'affichage du site : « soir » (sombre, par défaut) ou « jour » (clair). Mémorisé dans un cookie. */
export type Theme = 'soir' | 'jour';

export const COOKIE_THEME = 'li_theme';
export const THEME_DEFAUT: Theme = 'soir';

export function estTheme(v: string | null | undefined): v is Theme {
  return v === 'soir' || v === 'jour';
}

/** Couleur de la barre du navigateur (meta theme-color) pour chaque thème. */
export const COULEUR_BARRE: Record<Theme, string> = { soir: '#0F0B11', jour: '#FBF6EE' };

/**
 * Script inline exécuté avant le premier rendu : applique le thème du cookie sur <html>
 * pour qu'aucune page ne clignote, même quand elle est servie depuis le cache.
 */
export const SCRIPT_THEME = `(function(){try{var m=document.cookie.match(/(?:^|;\\s*)${COOKIE_THEME}=(soir|jour)/);var t=m?m[1]:'${THEME_DEFAUT}';var h=document.documentElement;h.setAttribute('data-theme',t);var c=document.querySelector('meta[name="theme-color"]');if(c)c.setAttribute('content',t==='jour'?'${COULEUR_BARRE.jour}':'${COULEUR_BARRE.soir}');}catch(e){}})();`;
