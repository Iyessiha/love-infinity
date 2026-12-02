'use client';
import { useState, type ReactNode } from 'react';
import { useT } from '@/components/I18n';

export function MoiOnglets({ profil, confiance }: { profil: ReactNode; confiance: ReactNode }) {
  const t = useT();
  const [onglet, setOnglet] = useState<'profil' | 'confiance'>('profil');
  return (
    <div className="moi-tabs-wrap">
      <div className="moi-tabs" role="tablist" aria-label={t('moi.tabsAria')}>
        <button
          type="button"
          role="tab"
          aria-selected={onglet === 'profil'}
          className={`moi-tab${onglet === 'profil' ? ' on' : ''}`}
          onClick={() => setOnglet('profil')}
        >
          {t('moi.tabProfil')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={onglet === 'confiance'}
          className={`moi-tab${onglet === 'confiance' ? ' on' : ''}`}
          onClick={() => setOnglet('confiance')}
        >
          {t('moi.tabConfiance')}
        </button>
      </div>
      <div className="moi-tab-panel" role="tabpanel">
        {onglet === 'profil' ? profil : confiance}
      </div>
    </div>
  );
}
