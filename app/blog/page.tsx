export const dynamic = 'force-static';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { BarreMembre } from '@/components/BarreMembre';
import { alternates } from '@/lib/i18n';
import { ARTICLES } from '@/lib/blog';
import '@/app/landing.css';
import '@/app/blog.css';

export const metadata: Metadata = {
  title: 'Blog · Conseils et guides rencontre — Love Infinity',
  description: "Conseils rencontre, sécurité, vérification de profil et vie pratique à Abidjan et en Afrique de l'Ouest : le blog de Love Infinity.",
  alternates: alternates('fr', '/blog'),
};

export default function BlogIndex() {
  const categories = Array.from(new Set(ARTICLES.map((a) => a.categorie)));
  return (
    <main className="lp">
      <header className="lp-doc-tete">
        <div className="lp-wrap">
          <SiteNav lang="fr" path="/blog" sombre />
          <h1>Le blog Love Infinity</h1>
          <p className="lp-doc-intro">Conseils de rencontre, sécurité en ligne et vie pratique à Abidjan et en Afrique de l'Ouest — pour mieux rencontrer, en toute confiance.</p>
          <div className="blog-intro-cats">
            {categories.map((c) => <span key={c} className="blog-cat">{c}</span>)}
          </div>
        </div>
      </header>
      <div className="lp-wrap" style={{ paddingBlock: '48px 72px' }}>
        <div className="blog-grille">
          {ARTICLES.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map((a) => (
            <Link key={a.slug} href={`/blog/${a.slug}`} className="blog-carte">
              <span className="blog-carte-etq">{a.categorie} · <time dateTime={a.date}>{a.dateAffichee}</time> · {a.tempsLecture}</span>
              <h2>{a.titre}</h2>
              <p>{a.extrait}</p>
              <span className="blog-carte-lire">Lire l'article →</span>
            </Link>
          ))}
        </div>
      </div>
      <SiteFooter lang="fr" path="/blog" />
      <BarreMembre lang="fr" />
    </main>
  );
}
