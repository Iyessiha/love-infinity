import type { Metadata, Viewport } from 'next';
import { InstallApp } from '@/components/InstallApp';
import { SonsApp } from '@/components/SonsApp';
import { CadeauxRecusApp } from '@/components/CadeauxRecusApp';
import { PresenceApp } from '@/components/PresenceApp';
import { GuideApp } from '@/components/GuideApp';
import { LangRacine } from '@/components/I18n';
import { DeviseApp } from '@/components/Devise';
import { PaiementRetourApp } from '@/components/PaiementRetourApp';
import { Pixels } from '@/components/Pixels';
import { Parallaxe } from '@/components/Parallaxe';
import { lirePixels } from '@/lib/pixels';
import './globals.css';
// Couche « luxe » : jetons de la palette d'origine, verre dépoli, micro-interactions, parallaxe.
import './luxe.css';
import './video-format.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.loveinfinity.app'),
  title: { default: 'loveinfinity', template: '%s' },
  openGraph: { siteName: 'loveinfinity', type: 'website', locale: 'fr_FR', alternateLocale: ['en_GB'] },
  twitter: { card: 'summary_large_image' },
  description: 'Ici, tout le monde est vrai. Rencontres vérifiées à Abidjan.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'loveinfinity', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#4A0E2E',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const pixels = await lirePixels();
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Playfair+Display:wght@500;600;700&display=swap"
        />
      </head>
      <body>
        {children}
        {/* Parallaxe au défilement des éléments data-parallaxe (désactivée si mouvement réduit). */}
        <Parallaxe />
        {/* Composants montés hors des pages : langue (cookie), devise des réglages, retour de paiement, présence, guide. */}
        <LangRacine><DeviseApp /><PaiementRetourApp /><InstallApp /><SonsApp /><CadeauxRecusApp /><PresenceApp /><GuideApp /><Pixels config={pixels} /></LangRacine>
      </body>
    </html>
  );
}
