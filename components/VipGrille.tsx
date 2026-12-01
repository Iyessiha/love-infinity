'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { EcranMatch, type Carte } from '@/components/Pile';
import { usePresenceEnLigne } from '@/components/PresenceApp';
import { useT } from '@/components/I18n';
import { lieu } from '@/lib/pays';
import { Check, CrownIcon, HeartIcon, LockIcon, PinIcon, ShieldIcon } from '@/components/Icons';

export type VipCarte = {
  id: string;
  prenom: string;
  age: number;
  ville: string;
  pays?: string;
  niveau: number;
  membrePremium?: boolean;
  photo: string | null;
};

type FiltreVip = 'tous' | 'pays' | 'id' | 'online';

export function VipGrille({
  cartes,
  premium,
  monPays,
  moi,
}: {
  cartes: VipCarte[];
  premium: boolean;
  monPays?: string;
  moi?: { prenom: string; photo: string | null };
}) {
  const t = useT();
  const router = useRouter();
  const presences = usePresenceEnLigne();
  const [filtre, setFiltre] = useState<FiltreVip>('tous');
  const [aimes, setAimes] = useState<Set<string>>(new Set());
  const [occupe, setOccupe] = useState<string>();
  const [info, setInfo] = useState<{ msg: string; lien?: string }>();
  const [celebration, setCelebration] = useState<{ carte: Carte; matchId: string | null } | null>(null);

  const nbMonPays = monPays ? cartes.filter((c) => c.pays === monPays).length : 0;
  const nbId = cartes.filter((c) => c.niveau >= 3).length;
  const nbEnLigne = premium ? cartes.filter((c) => presences.has(c.id)).length : 0;

  const vus = cartes.filter((c) => {
    if (filtre === 'pays') return Boolean(monPays && c.pays === monPays);
    if (filtre === 'id') return c.niveau >= 3;
    if (filtre === 'online') return premium && presences.has(c.id);
    return true;
  });

  async function aimer(c: VipCarte) {
    if (occupe || aimes.has(c.id)) return;
    setOccupe(c.id);
    setInfo(undefined);
    try {
      const r = await fetch('/api/swipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: c.id, action: 'like' }),
      });
      if (r.status === 401) { router.push('/connexion'); return; }
      const j = await r.json();
      if (!j.ok) {
        setInfo({ msg: j.message ?? t('c.actionErr'), lien: j.code === 'limite' ? '/abonnement?plan=premium#choix' : undefined });
        return;
      }
      setAimes((x) => new Set(x).add(c.id));
      if (j.match) {
        const carteMatch: Carte = {
          id: c.id,
          prenom: c.prenom,
          age: c.age,
          ville: c.ville,
          pays: c.pays,
          bio: null,
          intention: null,
          profession: null,
          interets: [],
          langues: [],
          verification_level: c.niveau,
          taille_cm: null,
          etudes: null,
          membre_depuis: '',
          photos: c.photo ? [c.photo] : [],
        };
        setCelebration({ carte: carteMatch, matchId: j.matchId ?? null });
      }
    } catch {
      setInfo({ msg: t('c.netErr') });
    } finally {
      setOccupe(undefined);
    }
  }

  if (cartes.length === 0) {
    return (
      <div className="vide vide-carte">
        <div className="rond-deco"><CrownIcon size={36} /></div>
        <h2>{t('vip.emptyT')}</h2>
        <p>{t('vip.emptyP')}</p>
        <Link className="cta" style={{ maxWidth: 300 }} href="/decouvrir">{t('vip.emptyCta')}</Link>
        {!premium && <Link className="lien-doux" href="/abonnement?plan=premium#choix">{t('vip.emptyPrem')}</Link>}
      </div>
    );
  }

  const afficherFiltres =
    (nbMonPays > 0 && nbMonPays < cartes.length) ||
    (nbId > 0 && nbId < cartes.length) ||
    nbEnLigne > 0;

  return (
    <>
      {!premium && (
        <section className="bandeau vip-upsell" aria-label={t('vip.unlock')}>
          <div className="bandeau-tete">
            <span className="bandeau-ico"><CrownIcon size={18} /></span>
            <h2>{t.n('vip.banner', cartes.length)}</h2>
          </div>
          <p>{t('vip.bannerP')}</p>
          <Link className="cta or" href="/abonnement?plan=premium#choix">
            <CrownIcon size={17} /> {t('vip.unlock')}
          </Link>
        </section>
      )}

      {afficherFiltres && (
        <div className="sec-filtres" role="group" aria-label={t('vip.title')}>
          <button type="button" aria-pressed={filtre === 'tous'} onClick={() => setFiltre('tous')}>
            {t('vip.all')} <small>{cartes.length}</small>
          </button>
          {nbMonPays > 0 && nbMonPays < cartes.length && (
            <button type="button" aria-pressed={filtre === 'pays'} onClick={() => setFiltre('pays')}>
              <PinIcon size={13} /> {t('vip.sameCountry')} <small>{nbMonPays}</small>
            </button>
          )}
          {nbId > 0 && nbId < cartes.length && (
            <button type="button" aria-pressed={filtre === 'id'} onClick={() => setFiltre('id')}>
              <ShieldIcon size={13} /> {t('vip.idFilter')} <small>{nbId}</small>
            </button>
          )}
          {premium && nbEnLigne > 0 && (
            <button type="button" aria-pressed={filtre === 'online'} onClick={() => setFiltre('online')}>
              <i className="pt-online" aria-hidden="true" /> {t('vip.online')} <small>{nbEnLigne}</small>
            </button>
          )}
        </div>
      )}

      {info && (
        <div className="erreur" role="status">
          {info.msg} {info.lien && <Link href={info.lien} style={{ fontWeight: 800, textDecoration: 'underline' }}>→</Link>}
        </div>
      )}

      {vus.length === 0 ? (
        <div className="vide vide-compact">
          <p>{t('vip.noFilter')}</p>
          <button type="button" className="cta ghost" style={{ maxWidth: 240, height: 44, fontSize: 14.5 }} onClick={() => setFiltre('tous')}>
            {t('vip.seeAll')}
          </button>
        </div>
      ) : (
        <ul className="vip-grille">
          {vus.map((c, idx) => {
            const enLigne = premium && presences.has(c.id);
            const dejaAime = aimes.has(c.id);
            const loc = lieu(c.ville, c.pays, t.lang);

            const contenu = (
              <>
                <div className="vip-top-row">
                  <span className="vip-tag"><CrownIcon size={12} /> {t('vip.tag')}</span>
                  {enLigne && <span className="lk-pill-online" title={t('vip.online')} />}
                </div>

                {c.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.photo} alt="" loading="lazy" />
                ) : (
                  <span className="vip-lock">
                    <span className="vip-lock-rond"><LockIcon size={22} /></span>
                    <b>{t('vip.locked')}</b>
                    <small>{t('vip.tapUnlock')}</small>
                  </span>
                )}

                <span className={`vip-nom${premium ? ' avec-btn' : ''}`}>
                  <b className="vip-nom-titre">{c.prenom}, {c.age}</b>
                  <small>
                    <span className="vip-lieu"><PinIcon size={11} /> {loc}</span>
                    {c.niveau >= 2 && (
                      <span className="vip-ok">
                        <ShieldIcon size={11} /> {t(c.niveau >= 3 ? 'vip.idOk' : 'vip.verified2')}
                      </span>
                    )}
                  </small>
                </span>
              </>
            );

            return (
              <li key={c.id} className={`vip-carte${c.photo ? '' : ` flou v-${idx % 4}`}`}>
                {premium ? (
                  <>
                    <Link href={`/vip/${c.id}`} aria-label={`${c.prenom}, ${c.age}`}>{contenu}</Link>
                    <button
                      type="button"
                      className={`vip-like${dejaAime ? ' on' : ''}`}
                      disabled={dejaAime || occupe === c.id}
                      onClick={() => void aimer(c)}
                      aria-label={dejaAime ? t('vip.liked') : t('st.like', { name: c.prenom })}
                      title={dejaAime ? t('vip.liked') : t('st.like', { name: c.prenom })}
                    >
                      {dejaAime ? <Check size={18} /> : <HeartIcon size={20} filled={false} />}
                    </button>
                  </>
                ) : (
                  <Link href="/abonnement?plan=premium#choix" aria-label={t('vip.unlock')}>{contenu}</Link>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {celebration && (
        <EcranMatch
          c={celebration.carte}
          moi={{ prenom: moi?.prenom ?? '', photo: moi?.photo ?? null }}
          matchId={celebration.matchId}
          onClose={() => setCelebration(null)}
        />
      )}
    </>
  );
}
