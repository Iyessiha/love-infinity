'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FicheProfil } from '@/components/FicheProfil';
import { EcranMatch, type Carte } from '@/components/Pile';
import { usePresenceEnLigne } from '@/components/PresenceApp';
import { FlowerIcon, GiftIcon, HeartIcon, LockIcon, MsgIcon, PinIcon, ShieldIcon, XIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import { lieu } from '@/lib/pays';
import { estMisEnAvant, iconeCadeau, imageCadeau } from '@/lib/cadeaux';
import { useMontant } from '@/components/Devise';

/** Cadeau d'attention joint à un like : mis en avant dans la file, révélé même sans Premium. */
export type CadeauRecu = { id: string; nom: string; icone: string; prix: number; net: number; creeLe: string; remercie: boolean };

export type LikeRecu = {
  id: string;
  prenom: string | null;
  age: number | null;
  ville: string | null;
  pays?: string | null;
  niveau?: number;
  photo: string | null;
  note: string | null;
  recent?: boolean;
  carte?: Carte;
  cadeau?: CadeauRecu | null;
};

type FiltreLike = 'tous' | 'msg' | 'online';

export function LikesGrille({
  likes,
  premium,
  moi,
}: {
  likes: LikeRecu[];
  premium: boolean;
  moi?: { prenom: string; photo: string | null; interets?: string[]; langues?: string[] };
}) {
  const router = useRouter();
  const t = useT();
  const montant = useMontant();
  const presences = usePresenceEnLigne();
  const [filtre, setFiltre] = useState<FiltreLike>('tous');
  const [faits, setFaits] = useState<Record<string, 'match' | 'pass'>>({});
  const [mercis, setMercis] = useState<Record<string, boolean>>({});
  const [matchIds, setMatchIds] = useState<Record<string, string | null>>({});
  const [occupe, setOccupe] = useState<string>();
  const [erreur, setErreur] = useState<string>();
  const [ficheId, setFicheId] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ carte: Carte; matchId: string | null } | null>(null);

  const estEnLigne = (l: LikeRecu) =>
    Boolean(premium && l.carte?.presence_visible !== false && (presences.has(l.id) || l.carte?.en_ligne));

  const nbMsg = likes.filter((l) => Boolean(l.note)).length;
  const nbEnLigne = premium ? likes.filter((l) => estEnLigne(l)).length : 0;

  const vus = likes.filter((l) => {
    if (filtre === 'msg') return Boolean(l.note);
    if (filtre === 'online') return estEnLigne(l);
    return true;
  });

  async function agir(l: LikeRecu, action: 'like' | 'pass') {
    if (occupe) return;
    setOccupe(l.id);
    setErreur(undefined);
    try {
      const r = await fetch('/api/swipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: l.id, action }),
      });
      if (r.status === 401) { router.push('/connexion'); return; }
      const j = await r.json().catch(() => null);
      if (!j?.ok) {
        setErreur(j?.message ?? t('c.actionErr'));
        return;
      }
      const estMatch = action === 'like' && Boolean(j.match);
      setFaits((s) => ({ ...s, [l.id]: estMatch ? 'match' : 'pass' }));
      if (estMatch) {
        const mId = j.matchId ?? null;
        setMatchIds((s) => ({ ...s, [l.id]: mId }));
        setFicheId(null);
        const carteMatch: Carte = l.carte ?? {
          id: l.id,
          prenom: l.prenom ?? '',
          age: l.age ?? 18,
          ville: l.ville ?? '',
          pays: l.pays ?? undefined,
          bio: null,
          intention: null,
          profession: null,
          interets: [],
          langues: [],
          verification_level: l.niveau ?? 0,
          taille_cm: null,
          etudes: null,
          membre_depuis: '',
          photos: l.photo ? [l.photo] : [],
        };
        setCelebration({ carte: carteMatch, matchId: mId });
      } else {
        setFicheId(null);
      }
      router.refresh();
    } catch {
      setErreur(t('c.netErr'));
    } finally {
      setOccupe(undefined);
    }
  }

  /** « Merci 🌸 » : accusé de réception sans like en retour (donc sans match). Silencieux en cas d'échec réseau. */
  async function remercier(l: LikeRecu) {
    if (!l.cadeau || occupe) return;
    setOccupe(l.id);
    setErreur(undefined);
    try {
      const r = await fetch('/api/cadeau/merci', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: l.cadeau.id }) });
      if (r.status === 401) { router.push('/connexion'); return; }
      const j = await r.json().catch(() => null);
      if (!j?.ok) { setErreur(j?.message ?? t('c.actionErr')); return; }
      setMercis((m) => ({ ...m, [l.id]: true }));
    } catch {
      setErreur(t('c.netErr'));
    } finally {
      setOccupe(undefined);
    }
  }

  const ficheCourante = ficheId ? likes.find((x) => x.id === ficheId) : undefined;

  return (
    <>
      {(nbMsg > 0 || nbEnLigne > 0) && (
        <div className="sec-filtres" role="group" aria-label={t('likes.title')}>
          <button type="button" aria-pressed={filtre === 'tous'} onClick={() => setFiltre('tous')}>
            {t('likes.all')} <small>{likes.length}</small>
          </button>
          {nbMsg > 0 && (
            <button type="button" aria-pressed={filtre === 'msg'} onClick={() => setFiltre('msg')}>
              <MsgIcon size={14} /> {t('likes.withMsg')} <small>{nbMsg}</small>
            </button>
          )}
          {premium && nbEnLigne > 0 && (
            <button type="button" aria-pressed={filtre === 'online'} onClick={() => setFiltre('online')}>
              <i className="pt-online" aria-hidden="true" /> {t('likes.online')} <small>{nbEnLigne}</small>
            </button>
          )}
        </div>
      )}

      {erreur && <div className="erreur" role="alert">{erreur}</div>}

      {vus.length === 0 ? (
        <div className="vide vide-compact">
          <p>{t('likes.noFilter')}</p>
          <button type="button" className="cta ghost" style={{ maxWidth: 240, height: 44, fontSize: 14.5 }} onClick={() => setFiltre('tous')}>
            {t('likes.seeAll')}
          </button>
        </div>
      ) : (
        <div className="grille-likes">
          {vus.map((l, idx) => {
            const etat = faits[l.id];
            const enLigne = estEnLigne(l);
            const loc = l.ville ? lieu(l.ville, l.pays ?? undefined, t.lang) : '';

            // Sans Premium, seuls les likes avec cadeau sont révélés ; les autres restent des cartes mystère.
            if (!premium && !l.cadeau) {
              return (
                <Link
                  key={l.id}
                  href="/abonnement?plan=premium#choix"
                  className={`lk flou lk-mystere m-${idx % 4}`}
                  aria-label={t('likes.tapUnlock')}
                >
                  <span className="lk-silhouette" aria-hidden="true" />
                  <div className="lk-badges-top">
                    {l.recent && <span className="lk-pill-new">{t('likes.newTag')}</span>}
                    {l.note && <span className="lk-pill-msg"><MsgIcon size={12} /> {l.note}</span>}
                  </div>
                  <div className="lk-cadenas">
                    <span className="lk-cadenas-rond"><LockIcon size={22} /></span>
                    <b>{t('likes.someone')}</b>
                    <small>{t('likes.tapUnlock')}</small>
                  </div>
                </Link>
              );
            }

            const cadeau = l.cadeau;
            const enAvant = Boolean(cadeau && estMisEnAvant(cadeau.prix, cadeau.creeLe));
            const remercie = Boolean(cadeau && (cadeau.remercie || mercis[l.id]));
            return (
              <article key={l.id} className={`lk${enAvant ? ' lk-cadeau' : ''}${etat === 'pass' ? ' lk-passe' : ''}${etat === 'match' ? ' lk-matche' : ''}`}>
                <button
                  type="button"
                  className="lk-media-btn"
                  onClick={() => l.carte && setFicheId(l.id)}
                  aria-label={t('likes.viewProfile', { name: l.prenom ?? '' })}
                >
                  {l.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.photo} alt={t('pile.photoN', { n: 1, name: l.prenom ?? '' })} loading="lazy" />
                  ) : (
                    <span className="lk-initiale" aria-hidden="true">{l.prenom?.charAt(0).toUpperCase() || '♥'}</span>
                  )}
                </button>

                <div className="lk-badges-top">
                  {l.recent && !cadeau && <span className="lk-pill-new">{t('likes.newTag')}</span>}
                  {cadeau && (
                    <span className="lk-pill-cadeau" title={t('likes.giftAria', { name: cadeau.nom, x: montant(cadeau.prix) })}>
                      {imageCadeau(cadeau.icone, 192)
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={imageCadeau(cadeau.icone, 192)} alt="" width={20} height={20} />
                        : <i aria-hidden="true">{iconeCadeau(cadeau.icone)}</i>}
                      {cadeau.nom} · {montant(cadeau.prix)}
                    </span>
                  )}
                  {(l.niveau ?? 0) >= 2 && (
                    <span className="lk-pill-verif" title={t((l.niveau ?? 0) >= 3 ? 'vip.idOk' : 'vip.verified2')}>
                      <ShieldIcon size={12} />
                    </span>
                  )}
                  {enLigne && <span className="lk-pill-online" title={t('likes.online')} />}
                </div>

                <div className="lk-txt">
                  <button
                    type="button"
                    className="lk-identite"
                    onClick={() => l.carte && setFicheId(l.id)}
                  >
                    <b>{l.prenom}, {l.age}</b>
                    {loc && <small><PinIcon size={12} /> {loc}</small>}
                  </button>

                  {l.note && <span className="lk-note">« {l.note} »</span>}
                  {cadeau && <span className="lk-cadeau-net"><GiftIcon size={12} /> {t('likes.giftNet', { x: montant(cadeau.net) })}</span>}

                  {!etat && (
                    <div className="lk-act">
                      <button
                        type="button"
                        className="n"
                        disabled={occupe === l.id}
                        onClick={() => void agir(l, 'pass')}
                        aria-label={t('pile.passAria', { name: l.prenom ?? '' })}
                      >
                        <XIcon size={16} />
                      </button>
                      <button
                        type="button"
                        className="o"
                        disabled={occupe === l.id}
                        onClick={() => void agir(l, 'like')}
                        aria-label={t('likes.likeBackAria', { name: l.prenom ?? '' })}
                      >
                        <HeartIcon size={15} /> {t(cadeau ? 'likes.respond' : 'likes.likeBack')}
                      </button>
                    </div>
                  )}

                  {cadeau && !etat && (
                    remercie
                      ? <span className="lk-merci fait"><FlowerIcon size={14} filled /> {t('likes.merciFait')}</span>
                      : (
                        <button type="button" className="lk-merci" disabled={occupe === l.id} onClick={() => void remercier(l)} aria-label={t('likes.merciAria', { name: l.prenom ?? '' })}>
                          <FlowerIcon size={14} filled /> {t('likes.merci')}
                        </button>
                      )
                  )}

                  {etat === 'match' && (
                    <Link
                      className="lk-match-lien"
                      href={matchIds[l.id] ? `/matchs/${matchIds[l.id]}` : '/matchs'}
                    >
                      <MsgIcon size={15} /> {t('likes.matchBtn')}
                    </Link>
                  )}

                  {etat === 'pass' && <span className="lk-etat-pass">{t('likes.passed')}</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {ficheCourante?.carte && (
        <FicheProfil
          voyeurPremium={premium}
          masquerMessage
          c={ficheCourante.carte}
          commun={{ interets: moi?.interets, langues: moi?.langues }}
          enLigne={estEnLigne(ficheCourante)}
          occupe={occupe === ficheCourante.id}
          onClose={() => setFicheId(null)}
          onPass={() => void agir(ficheCourante, 'pass')}
          onLike={() => void agir(ficheCourante, 'like')}
          onSignale={() => { setFicheId(null); router.refresh(); }}
        />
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
