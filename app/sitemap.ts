import type { MetadataRoute } from 'next';
import { ARTICLES } from '@/lib/blog';
import { PUBLIC, href } from '@/lib/i18n';

// Hôte canonique : loveinfinity.app redirige vers www.loveinfinity.app, le sitemap ne liste donc que le second.
const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.loveinfinity.app').replace(/\/+$/, '');
// '/' s'écrit sans barre finale, sinon Google voit deux URL pour la même page.
const url = (chemin: string) => `${site}${chemin === '/' ? '' : chemin}`;

// Pages publiques traduites : la liste suit lib/i18n.ts, seule source du couple FR/EN (hreflang + liens du site).
// Pages publiques en français seulement : pas d'équivalent anglais, donc pas de hreflang « en » à publier.
const FR_SEUL = ['/blog', '/comment-on-verifie'];
// Mentions légales : elles changent rarement, priorité basse.
const LEGAL = ['/conditions', '/confidentialite', '/mentions-legales', '/remboursement', '/regles-communaute'];
// Priorités déclaratives (Google les ignore largement) : ce qui convertit devant, le juridique derrière.
const PRIORITES: Record<string, number> = {
  '/': 1, '/tarifs': 0.9, '/comment-ca-marche': 0.8, '/securite': 0.8, '/faq': 0.7, '/ambassadeurs': 0.7, '/blog': 0.7, '/contact': 0.6,
};

type Entree = MetadataRoute.Sitemap[number];
const arrondi = (n: number) => Math.round(n * 10) / 10;

/**
 * Une page dans ses deux langues. Les deux URL portent le même jeu hreflang : une déclaration
 * non réciproque (le FR pointe l'EN, l'EN ne pointe personne) est tout simplement ignorée par Google.
 * x-default = la version française, celle servie par défaut et celle des mentions légales.
 */
function bilingue(chemin: string): Entree[] {
  const fr = url(chemin);
  const en = url(href('en', chemin));
  const languages = { fr, en, 'x-default': fr };
  const changeFrequency = LEGAL.includes(chemin) ? 'yearly' : 'monthly';
  const priorite = PRIORITES[chemin] ?? 0.5;
  return [
    { url: fr, changeFrequency, priority: priorite, alternates: { languages } },
    { url: en, changeFrequency, priority: arrondi(priorite - 0.1), alternates: { languages } },
  ];
}

/** Page dans une seule langue : x-default renvoie à elle-même. */
function monolingue(chemin: string, options: { changeFrequency?: Entree['changeFrequency']; priority?: number; lastModified?: Date } = {}): Entree {
  const u = url(chemin);
  return {
    url: u,
    ...(options.lastModified ? { lastModified: options.lastModified } : {}),
    changeFrequency: options.changeFrequency ?? 'monthly',
    priority: options.priority ?? PRIORITES[chemin] ?? 0.5,
    alternates: { languages: { fr: u, 'x-default': u } },
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  // Date de publication à midi UTC : à minuit pile, le fuseau du serveur ferait reculer l'article d'un jour.
  const articles = ARTICLES.map((a) =>
    monolingue(`/blog/${a.slug}`, { lastModified: new Date(`${a.date}T12:00:00.000Z`), changeFrequency: 'yearly', priority: 0.6 }),
  );
  return [
    ...PUBLIC.flatMap(bilingue),
    ...FR_SEUL.map((chemin) => monolingue(chemin, chemin === '/blog' ? { changeFrequency: 'weekly' } : {})),
    ...articles,
  ];
  // Volontairement absents : /futur et /en/futur (robots noindex), /connexion et /inscription (formulaires),
  // et tout l'espace membre (découvrir, fil, matchs, moi, profil, VIP, abonnement, vérification, admin),
  // réservé aux membres connectés et déjà exclu par robots.txt.
}
