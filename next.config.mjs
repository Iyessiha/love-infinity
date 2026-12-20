/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Par défaut Next limite les Server Actions à 1 Mo : l'upload de photos admin (compte officiel) échouait en 413.
  // 4,5 Mo est la limite de corps de requête des fonctions Vercel.
  experimental: {
    serverActions: { bodySizeLimit: '4.5mb' },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
              "media-src 'self' https://*.supabase.co blob: https://assets.mixkit.co",
              "frame-src https://challenges.cloudflare.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              'upgrade-insecure-requests',
            ].join('; '),
          },
        ],
      },
      {
        // Ce ne sont pas des pages mais des ressources. Google les découvre dans le HTML, les explore, ne peut
        // pas les indexer — et le rapport Search Console les empile (« Explorée, actuellement non indexée ») :
        // chaque déploiement change le nom de hash des fichiers et ajoute l'argument ?dpl= de Vercel.
        // noindex, et surtout pas un Disallow dans robots.txt : le CSS doit rester accessible au crawler,
        // sinon Google ne peut plus render les pages en version mobile et ça pénalise le classement.
        source: '/_next/static/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
      {
        // Image Open Graph générée (route dynamique), manifeste PWA et service worker : des fichiers techniques.
        source: '/opengraph-image',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
      {
        source: '/manifest.webmanifest',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
      {
        source: '/sw.js',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
      {
        // Fichiers sonores de l'interface et d'ambiance : des ressources, pas des pages.
        source: '/sons/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
    ];
  },
};
export default nextConfig;
