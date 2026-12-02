'use client';
import { useState } from 'react';
import { useT } from '@/components/I18n';

export function CarteParrainage({ code, valides, enAttente }: { code: string; valides: number; enAttente: number }) {
  const t = useT();
  const [copie, setCopie] = useState(false);
  const lien = typeof window !== 'undefined' ? `${window.location.origin}/inscription?ref=${code}` : `https://loveinfinity.app/inscription?ref=${code}`;

  async function copier() {
    try {
      await navigator.clipboard.writeText(lien);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch { /* ignore */ }
  }

  async function partager() {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title: 'Love Infinity', text: t('ref.shareText', { code }), url: lien });
        return;
      } catch { /* fallback copy */ }
    }
    await copier();
  }

  return (
    <section className="moi-carte ref-carte" aria-label={t('ref.title')}>
      <div className="ref-haut">
        <span className="ref-badge">🤝 {t('ref.badge')}</span>
        <strong>{t('ref.title')}</strong>
        <p className="small">{t('ref.sub')}</p>
      </div>
      <div className="ref-code-row">
        <code className="ref-code">{code}</code>
        <button type="button" className="cta ghost" style={{ height: 38, padding: '0 14px', fontSize: 13 }} onClick={copier}>
          {copie ? t('ref.copied') : t('ref.copy')}
        </button>
        <button type="button" className="cta" style={{ height: 38, padding: '0 14px', fontSize: 13 }} onClick={partager}>
          {t('ref.share')}
        </button>
      </div>
      <div className="ref-stats">
        <span><b>{valides}</b> {t('ref.validated')}</span>
        <span><b>{enAttente}</b> {t('ref.pending')}</span>
      </div>
    </section>
  );
}
