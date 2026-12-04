import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { NavMenu } from '@/components/NavMenu';
import { LangSetter } from '@/components/LangSetter';
import { YoutubeIcon, FacebookIcon, TiktokIcon, InstagramIcon, SnapchatIcon, LinkedinIcon } from '@/components/Icons';
import { SITE } from '@/lib/site';
import { href, tr, type Lang } from '@/lib/i18n';
import '@/app/landing.css';

export function SiteNav({ lang, path, sombre = false }: { lang: Lang; path: string; sombre?: boolean }) {
  const t = tr(lang);
  const liens = [
    { href: href(lang, '/comment-ca-marche'), label: t('Comment ça marche', 'How it works') },
    { href: href(lang, '/securite'), label: t('Sécurité', 'Safety') },
    { href: href(lang, '/tarifs'), label: t('Tarifs', 'Pricing') },
    { href: href(lang, '/faq'), label: t('Questions', 'FAQ') },
    { href: '/blog', label: t('Blog', 'Blog') },
  ];
  return (
    <div className={`lp-nav${sombre ? ' sombre' : ''}`}>
      <LangSetter lang={lang} />
      <Link href={href(lang, '/')} className="lp-marque" aria-label={`${SITE.nom} – ${t('accueil', 'home')}`}>
        <Logo width={40} blanc /><span>Love Infinity</span>
      </Link>
      <NavMenu liens={liens} lang={lang} hrefFr={href('fr', path)} hrefEn={href('en', path)}
        connexion={t('Me connecter', 'Log in')} cta={t('Créer mon compte', 'Sign up')}
        menu={t('Menu', 'Menu')} fermer={t('Fermer le menu', 'Close menu')} langue={t('Langue', 'Language')} />
    </div>
  );
}

export function SiteFooter({ lang, path, credits }: { lang: Lang; path: string; credits?: string }) {
  const t = tr(lang);
  const autre: Lang = lang === 'fr' ? 'en' : 'fr';
  return (
    <footer className="lp-pied">
      <div className="lp-wrap lp-pied-grille">
        <div>
          <b className="lp-pied-titre">{SITE.nom}</b>
          <p>{t('Des rencontres vérifiées, partout où nous ouvrons.', 'Verified dating, wherever we open.')}</p>
          <p>{t('Réservé aux personnes de 18 ans et plus.', 'For people aged 18 and over.')}</p>
          <Link href={href(autre, path)} hrefLang={autre} lang={autre}>{autre === 'en' ? 'English' : 'Français'}</Link>
          <div className="lp-pied-social">
            <a href={SITE.reseaux.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube"><YoutubeIcon size={18} /></a>
            <a href={SITE.reseaux.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><FacebookIcon size={18} /></a>
            <a href={SITE.reseaux.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok"><TiktokIcon size={18} /></a>
            <a href={SITE.reseaux.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><InstagramIcon size={18} /></a>
            <a href={SITE.reseaux.snapchat} target="_blank" rel="noopener noreferrer" aria-label="Snapchat"><SnapchatIcon size={18} /></a>
            <a href={SITE.reseaux.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><LinkedinIcon size={18} /></a>
          </div>
        </div>
        <div>
          <b className="lp-pied-titre">{t('Découvrir', 'Discover')}</b>
          <Link href={href(lang, '/comment-ca-marche')}>{t('Comment ça marche', 'How it works')}</Link>
          <Link href={href(lang, '/securite')}>{t('Sécurité et vérification', 'Safety and verification')}</Link>
          <Link href={href(lang, '/tarifs')}>{t('Tarifs', 'Pricing')}</Link>
          <Link href={href(lang, '/ambassadeurs')}>{t('Programme Ambassadeur', 'Ambassador Program')}</Link>
          <Link href={href(lang, '/faq')}>{t('Questions fréquentes', 'FAQ')}</Link>
          <Link href="/blog">{t('Blog', 'Blog')}</Link>
        </div>
        <div>
          <b className="lp-pied-titre">{t('Informations légales', 'Legal')}</b>
          <Link href={href(lang, '/conditions')}>{t('Conditions d’utilisation', 'Terms of use')}</Link>
          <Link href={href(lang, '/confidentialite')}>{t('Confidentialité', 'Privacy')}</Link>
          <Link href={href(lang, '/regles-communaute')}>{t('Règles de la communauté', 'Community guidelines')}</Link>
          <Link href={href(lang, '/remboursement')}>{t('Remboursement', 'Refunds')}</Link>
          <Link href={href(lang, '/mentions-legales')}>{t('Mentions légales', 'Legal notice')}</Link>
          <Link href={href(lang, '/contact')}>{t('Nous contacter', 'Contact us')}</Link>
        </div>
      </div>
      <div className="lp-wrap"><p className="lp-credits">© {new Date().getFullYear()} {SITE.nom} · {t('Service édité et exploité par', 'A service published and operated by')} <b>{SITE.editeur}</b>, {t('Nouveau-Mexique, États-Unis', 'New Mexico, United States')}.{credits ? ` ${credits}` : ''}</p></div>
    </footer>
  );
}
