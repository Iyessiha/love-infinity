'use client';
import Link from 'next/link';
import { useState } from 'react';
import { AUTO } from '@/lib/auto';
import { usePresenceEnLigne } from '@/components/PresenceApp';
import { MsgIcon, XIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';

export type NouveauMatchItem = {
  id: string;
  autreId?: string;
  prenom: string;
  photo?: string;
};

export type ConvItem = {
  id: string;
  autreId?: string;
  prenom: string;
  photo?: string;
  dernier: string;
  quand: string;
  nonLus: number;
  moi: boolean;
  supprime: boolean;
};

type FiltreConv = 'tous' | 'nl' | 'online';

/** Boîte de réception : nouveaux matchs + conversations avec recherche unifiée, filtres et présence en ligne. */
export function ListeConvs({
  nouveaux = [],
  items,
}: {
  nouveaux?: NouveauMatchItem[];
  items: ConvItem[];
}) {
  const t = useT();
  const presences = usePresenceEnLigne();
  const [q, setQ] = useState('');
  const [filtre, setFiltre] = useState<FiltreConv>('tous');

  const n = q.trim().toLowerCase();
  const estEnLigne = (autreId?: string) => Boolean(autreId && presences.has(autreId));

  const nouveauxVus = nouveaux.filter((m) => {
    if (filtre === 'nl') return false;
    if (filtre === 'online' && !estEnLigne(m.autreId)) return false;
    if (n && !m.prenom.toLowerCase().includes(n)) return false;
    return true;
  });

  const convsVues = items.filter((m) => {
    if (filtre === 'nl' && m.nonLus <= 0) return false;
    if (filtre === 'online' && !estEnLigne(m.autreId)) return false;
    if (n && !m.prenom.toLowerCase().includes(n) && (m.supprime || !m.dernier.toLowerCase().includes(n))) return false;
    return true;
  });

  const totalNonLus = items.reduce((a, m) => a + (m.nonLus > 0 ? 1 : 0), 0);
  const totalEnLigne =
    nouveaux.filter((m) => estEnLigne(m.autreId)).length +
    items.filter((m) => estEnLigne(m.autreId)).length;

  const montrerRechercheEtFiltres = items.length + nouveaux.length >= 2 || totalNonLus > 0 || totalEnLigne > 0;

  return (
    <div className="msgs-boite">
      {montrerRechercheEtFiltres && (
        <div className="msgs-outils">
          <div className="recherche">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('msgs.search')}
              aria-label={t('msgs.search')}
            />
            {q && (
              <button type="button" className="recherche-x" onClick={() => setQ('')} aria-label={t('msgs.clear')}>
                <XIcon size={15} />
              </button>
            )}
          </div>

          {(totalNonLus > 0 || totalEnLigne > 0) && (
            <div className="sec-filtres" role="group" aria-label={t('msgs.convs')}>
              <button type="button" aria-pressed={filtre === 'tous'} onClick={() => setFiltre('tous')}>
                {t('msgs.all')}
              </button>
              {totalNonLus > 0 && (
                <button type="button" aria-pressed={filtre === 'nl'} onClick={() => setFiltre('nl')}>
                  {t('msgs.unread')} <small>{totalNonLus}</small>
                </button>
              )}
              {totalEnLigne > 0 && (
                <button type="button" aria-pressed={filtre === 'online'} onClick={() => setFiltre('online')}>
                  <i className="pt-online" aria-hidden="true" /> {t('msgs.online')} <small>{totalEnLigne}</small>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {nouveauxVus.length > 0 && (
        <section className="msgs-sec" aria-label={t('msgs.new')}>
          <div className="msgs-sec-tete">
            <h2>{t('msgs.new')}</h2>
            <span className="msgs-sec-nb">{nouveauxVus.length}</span>
          </div>
          <div className="nouveaux">
            {nouveauxVus.map((m) => {
              const online = estEnLigne(m.autreId);
              return (
                <Link key={m.id} className="nv" href={`/matchs/${m.id}`}>
                  <div className="nv-av-wrap">
                    <div className="av">
                      {m.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.photo} alt="" />
                      ) : (
                        <span className="av-init">{m.prenom.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    {online && <i className="av-online" aria-label={t('msgs.online')} />}
                  </div>
                  <b className="nv-nom">{m.prenom}</b>
                  <small className="nv-sous">{t('msgs.sayHi')}</small>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {items.length > 0 ? (
        <section className="msgs-sec" aria-label={t('msgs.convs')}>
          <div className="msgs-sec-tete">
            <h2>{t('msgs.convs')}</h2>
            <span className="msgs-sec-nb">{convsVues.length}</span>
          </div>

          {convsVues.length === 0 ? (
            <p className="small msgs-aucun" role="status">{t('msgs.noResult')}</p>
          ) : (
            <div className="convs-liste">
              {convsVues.map((m) => {
                const online = estEnLigne(m.autreId);
                return (
                  <Link key={m.id} href={`/matchs/${m.id}`} className={`conv${m.nonLus > 0 ? ' est-nl' : ''}`}>
                    <div className="conv-av-wrap">
                      <div className="av">
                        {m.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.photo} alt="" />
                        ) : (
                          <span className="av-init">{m.prenom.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      {online && <i className="av-online" aria-label={t('msgs.online')} />}
                    </div>
                    <div className="conv-corps">
                      <div className="conv-haut">
                        <b>{m.prenom}</b>
                        <span className="conv-quand">{m.quand}</span>
                      </div>
                      <div className="conv-bas">
                        <p className={`dern${m.nonLus > 0 ? ' nl' : ''}`}>
                          {m.supprime ? (
                            <em>{t('chat.deleted')}</em>
                          ) : (
                            <>
                              {m.moi && <span className="toi">{t('msgs.youPrefix')}</span>}
                              {AUTO[m.dernier]
                                ? t(AUTO[m.dernier])
                                : m.dernier.startsWith('🎲JEU|') || m.dernier.startsWith('🎲REP|')
                                  ? t('jeu.preview')
                                  : m.dernier}
                            </>
                          )}
                        </p>
                        {m.nonLus > 0 && <span className="pastille-nl">{m.nonLus}</span>}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      ) : nouveauxVus.length > 0 ? (
        <div className="msgs-invitation">
          <span className="msgs-inv-ico"><MsgIcon size={22} /></span>
          <div>
            <b>{t('msgs.startT')}</b>
            <p>{t('msgs.startP')}</p>
          </div>
        </div>
      ) : (
        <p className="small msgs-aucun" role="status">{t('msgs.noResult')}</p>
      )}
    </div>
  );
}
