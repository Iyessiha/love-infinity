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
import { SCRIPT_THEME, THEME_DEFAUT, COULEUR_BARRE } from '@/lib/theme';
import { lirePixels } from '@/lib/pixels';
import './globals.css';
// Couche « luxe » : jetons des thèmes soir/jour, typographie, verre, micro-interactions, parallaxe.
import './luxe.css';
import './video-format.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://loveinfinity.app'),
  title: { default: 'loveinfinity', template: '%s' },
  openGraph: { siteName: 'loveinfinity', type: 'website', locale: 'fr_FR', alternateLocale: ['en_GB'] },
  twitter: { card: 'summary_large_image' },
  description: 'Ici, tout le monde est vrai. Rencontres vérifiées à Abidjan.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'loveinfinity', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: COULEUR_BARRE[THEME_DEFAUT],
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const pixels = await lirePixels();
  return (
    <html lang="fr" data-theme={THEME_DEFAUT}>
      <head>
        {/* Thème Jour/Soir appliqué avant le premier rendu (cookie) : aucun clignotement. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_THEME }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Manrope:wght@400;500;600;700;800&display=swap"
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
