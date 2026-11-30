'use client';
import Link from 'next/link';
import { AUTO } from '@/lib/auto';
import { useState } from 'react';
import { useT } from '@/components/I18n';

export type ConvItem = { id: string; prenom: string; photo?: string; dernier: string; quand: string; nonLus: number; moi: boolean; supprime: boolean };

/** Conversations : recherche par prénom ou texte, filtre « Non lus ». */
export function ListeConvs({ items }: { items: ConvItem[] }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [nl, setNl] = useState(false);
  const n = q.trim().toLowerCase();
  const vus = items.filter((m) => (!nl || m.nonLus > 0) && (!n || m.prenom.toLowerCase().includes(n) || (!m.supprime && m.dernier.toLowerCase().includes(n))));
  const total = items.reduce((a, m) => a + (m.nonLus > 0 ? 1 : 0), 0);
  return (
    <section aria-label={t('msgs.convs')} className="col" style={{ gap: 10 }}>
      <h2 style={{ fontSize: 17 }}>{t('msgs.convs')}</h2>
      <div className="recherche">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('msgs.search')} aria-label={t('msgs.search')} />
      </div>
      <div className="filtres-conv" role="group">
        <button type="button" aria-pressed={!nl} onClick={() => setNl(false)}>{t('msgs.all')}</button>
        <button type="button" aria-pressed={nl} onClick={() => setNl(true)}>{t('msgs.unread')}{total > 0 ? ` · ${total}` : ''}</button>
      </div>
      {vus.length === 0 && <p className="small" role="status" style={{ textAlign: 'center', padding: '14px 0' }}>{t('msgs.noResult')}</p>}
      {vus.map((m) => (
        <Link key={m.id} href={`/matchs/${m.id}`} className="conv">
          <div className="av">{/* eslint-disable-next-line @next/next/no-img-element */ m.photo && <img src={m.photo} alt="" />}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <b>{m.prenom}</b>
            <p className={`dern${m.nonLus ? ' nl' : ''}`}>
              {m.supprime ? <em>{t('chat.deleted')}</em> : <>{m.moi && <span className="toi">{t('msgs.youPrefix')}</span>}{AUTO[m.dernier] ? t(AUTO[m.dernier]) : m.dernier}</>}
            </p>
          </div>
          <div className="meta">{m.quand}{m.nonLus > 0 && <span className="pastille-nl">{m.nonLus}</span>}</div>
        </Link>
      ))}
    </section>
  );
}
