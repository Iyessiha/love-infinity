export const dynamic = 'force-static';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { BarreMembre } from '@/components/BarreMembre';
import { BlogBlocs } from '@/components/BlogArticle';
import { alternates } from '@/lib/i18n';
import { ARTICLES, getArticle, articlesLies } from '@/lib/blog';
import '@/app/landing.css';
import '@/app/blog.css';

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = getArticle(slug);
  if (!a) return {};
  return {
    title: `${a.titre} — loveinfinity`,
    description: a.description,
    keywords: a.motsCles,
    alternates: alternates('fr', `/blog/${a.slug}`),
    openGraph: { title: a.titre, description: a.description, type: 'article', publishedTime: a.date },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = getArticle(slug);
  if (!a) notFound();
  const lies = articlesLies(a.slug);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.titre,
    description: a.description,
    datePublished: a.date,
    author: { '@type': 'Organization', name: 'loveinfinity' },
    publisher: { '@type': 'Organization', name: 'MonWe Infinity LLC' },
    keywords: a.motsCles.join(', '),
  };
  return (
    <main className="lp">
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="lp-doc-tete">
        <div className="lp-wrap">
          <SiteNav lang="fr" path={`/blog/${a.slug}`} sombre />
          <span className="blog-carte-etq" style={{ color: '#F6C453' }}>{a.categorie} · <time dateTime={a.date}>{a.dateAffichee}</time> · {a.tempsLecture}</span>
          <h1 style={{ marginTop: 12 }}>{a.titre}</h1>
          <p className="lp-doc-intro">{a.extrait}</p>
        </div>
      </header>
      <div className="lp-wrap lp-doc">
        <BlogBlocs blocs={a.blocs} />
        <div className="blog-mots-cles">
          {a.motsCles.map((m) => <span key={m} className="blog-mot-cle">#{m}</span>)}
        </div>

        {lies.length > 0 && (
          <div className="blog-liens-connexes">
            <h2>À lire aussi</h2>
            <div className="blog-liens-connexes-grille">
              {lies.map((l) => (
                <Link key={l.slug} href={`/blog/${l.slug}`} className="blog-lien-connexe">{l.titre}</Link>
              ))}
            </div>
          </div>
        )}
      </div>
      <section className="lp-final">
        <div className="lp-wrap">
          <h2>Prêt(e) à rencontrer quelqu'un de vrai ?</h2>
          <div className="lp-actions" style={{ marginTop: 28 }}>
            <Link href="/inscription" className="lp-btn or">Créer mon compte gratuit</Link>
            <Link href="/blog" className="lp-btn" style={{ background: 'rgba(255,255,255,.14)', color: 'var(--clair)', border: '1px solid rgba(255,255,255,.4)' }}>Voir tous les articles</Link>
          </div>
        </div>
      </section>
      <SiteFooter lang="fr" path={`/blog/${a.slug}`} />
      <BarreMembre lang="fr" />
    </main>
  );
}
