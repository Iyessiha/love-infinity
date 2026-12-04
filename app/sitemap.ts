import type { MetadataRoute } from 'next';
import { ARTICLES } from '@/lib/blog';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://loveinfinity.app').replace(/\/$/, '');
  const pages: [string, string][] = [
    ['/', '/en'], ['/tarifs', '/en/pricing'], ['/comment-ca-marche', '/en/how-it-works'], ['/securite', '/en/safety'],
    ['/faq', '/en/faq'], ['/conditions', '/en/terms'], ['/confidentialite', '/en/privacy'],
    ['/mentions-legales', '/en/legal-notice'], ['/contact', '/en/contact'], ['/remboursement', '/en/refunds'], ['/regles-communaute', '/en/community-guidelines'],
    ['/ambassadeurs', '/en/ambassador-program'],
  ];
  const bilingues: MetadataRoute.Sitemap = pages.flatMap(([fr, en]) => [
    { url: `${site}${fr === '/' ? '' : fr}`, changeFrequency: 'monthly' as const, priority: fr === '/' ? 1 : 0.7, alternates: { languages: { fr: `${site}${fr === '/' ? '' : fr}`, en: `${site}${en}` } } },
    { url: `${site}${en}`, changeFrequency: 'monthly' as const, priority: fr === '/' ? 0.9 : 0.6 },
  ]);
  const blog: MetadataRoute.Sitemap = [
    { url: `${site}/blog`, changeFrequency: 'weekly' as const, priority: 0.7 },
    ...ARTICLES.map((a) => ({
      url: `${site}/blog/${a.slug}`,
      lastModified: a.date,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
  return [...bilingues, ...blog];
}
