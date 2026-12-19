import type { MetadataRoute } from 'next';

// Tout ce qui suppose un compte connecté, ou qui n'a rien à faire dans un index. Rien de cette liste n'apparaît
// dans sitemap.xml : une URL interdite par robots.txt et publiée dans le sitemap est un signal contradictoire.
const PRIVE = [
  '/decouvrir', '/fil', '/likes', '/matchs', '/profil', '/vip', '/moi', '/telephone',
  '/verification', '/abonnement', '/paiement', '/accueil', '/espace', '/compte-suspendu',
  '/confirmer-email', '/mot-de-passe-oublie', '/nouveau-mot-de-passe', '/auth', '/admin', '/api',
];

export default function robots(): MetadataRoute.Robots {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.loveinfinity.app').replace(/\/+$/, '');
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVE }],
    sitemap: `${site}/sitemap.xml`,
  };
}
