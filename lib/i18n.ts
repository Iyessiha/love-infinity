export type Lang = 'fr' | 'en';
export const tr = (lang: Lang) => (fr: string, en: string) => (lang === 'en' ? en : fr);
// Adresse d'une page publique selon la langue : '/faq' → '/en/faq'
const SLUG_EN: Record<string, string> = { '/comment-ca-marche': '/how-it-works', '/securite': '/safety', '/tarifs': '/pricing', '/faq': '/faq', '/confidentialite': '/privacy', '/conditions': '/terms', '/mentions-legales': '/legal-notice', '/contact': '/contact', '/remboursement': '/refunds', '/regles-communaute': '/community-guidelines', '/ambassadeurs': '/ambassador-program' };
// Pages publiques disponibles en deux langues
export const PUBLIC = ['/', '/comment-ca-marche', '/securite', '/tarifs', '/faq', '/confidentialite', '/conditions', '/mentions-legales', '/contact', '/remboursement', '/regles-communaute', '/ambassadeurs'];
// Celles qui ont vraiment une page sous /en : PUBLIC, plus /futur (noindex, mais publié en anglais).
const AVEC_EN = new Set([...PUBLIC, '/futur']);
export const versionEn = (path: string) => AVEC_EN.has(path);
// Une page sans traduction (le blog, « comment on vérifie ») ramène le sélecteur sur l'accueil anglais, pas sur un 404.
export const href = (lang: Lang, path: string) => {
  if (lang === 'fr') return path;
  if (!versionEn(path)) return '/en';
  return path === '/' ? '/en' : `/en${SLUG_EN[path] ?? path}`;
};
// Hreflang de la page. On ne déclare « en » que si la page anglaise existe : une cible introuvable est
// ignorée par Google et contredit le sitemap.xml, qui ne liste que les versions publiées.
export const alternates = (lang: Lang, path: string) => {
  const fr = href('fr', path);
  if (!versionEn(path)) return { canonical: fr, languages: { fr, 'x-default': fr } };
  const en = href('en', path);
  return { canonical: href(lang, path), languages: { fr, en, 'x-default': fr } };
};
