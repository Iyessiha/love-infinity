'use client';
import Link from 'next/link';
import { useT } from '@/components/I18n';
import { Chevron, UserIcon, BriefcaseIcon, HeartIcon } from '@/components/Icons';

const ICONE_ETAPE = { 1: UserIcon, 2: BriefcaseIcon, 3: HeartIcon } as const;

/**
 * Cadre des pages « profil » de l'inscription. L'étape 1 (identité) est la seule obligatoire avant les photos ;
 * les étapes 2 et 3 (à propos, style de vie) sont des pages de complétion facultative, atteintes depuis /verification ou /moi.
 */
export function ProfilShell({ step, back, children }: { step: 1 | 2 | 3; back?: string; children: React.ReactNode }) {
  const t = useT();
  const Icone = ICONE_ETAPE[step];
  return (
    <main className="ph" style={{ gap: 12 }}>
      {back ? <Link className="back" href={back}><Chevron /> {t('c.back')}</Link> : <span className="back">&nbsp;</span>}
      <div className="bar"><i className="on"></i><i className="on"></i><i className="on"></i><i className="on"></i><i></i></div>
      <div className="row">
        <span className="ph-badge" aria-hidden="true"><Icone size={22} /></span>
        <h1 style={{ margin: 0 }}>{t(`pf.t${step}`)}</h1>
        <div className="sp"></div>
        <span className="small" style={{ whiteSpace: 'nowrap' }}>{t(step === 1 ? 'pf.lastStep' : 'pf.optional')}</span>
      </div>
      {children}
    </main>
  );
}
