'use client';
import Link from 'next/link';
import { useT } from '@/components/I18n';
import { HeartIcon, MsgIcon, PinIcon, ShieldIcon } from '@/components/Icons';
import { lieu } from '@/lib/pays';
import type { T } from '@/lib/dict';

/**
 * Un like que j'ai envoyé (mon swipe « like ») : le profil, mon mot, la date, et le match s'il y en a un.
 * Sans match, le statut reste « En attente » : on ne révèle jamais si l'autre a passé (ses swipes ne me sont pas lisibles).
 */
export type LikeEnvoye = {
  id: string;
  prenom: string;
  age: number | null;
  ville: string | null;
  pays: string | null;
  niveau: number;
  photo: string | null;
  note: string | null;
  le: string;
  matchId: string | null;
};

/** « Aujourd’hui à 14:05 », « mar. », « 3 nov. » — même règle que la liste des conversations. */
function quand(iso: string, t: T) {
  const d = new Date(iso);
  const jours = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (jours < 1) return t.time(d);
  if (jours < 7) return t.date(d, { weekday: 'short' });
  return t.date(d, { day: 'numeric', month: 'short' });
}

/** Grille « Envoyés » de l'écran Likes : les profils que j'ai likés, du plus récent au plus ancien. */
export function LikesEnvoyes({ envoyes }: { envoyes: LikeEnvoye[] }) {
  const t = useT();
  if (envoyes.length === 0) {
    return (
      <div className="vide vide-compact">
        <p>{t('likes.sentEmptyP')}</p>
        <Link className="cta" style={{ maxWidth: 300 }} href="/decouvrir">{t('likes.keepSwiping')}</Link>
      </div>
    );
  }
  return (
    <div className="grille-likes">
      {envoyes.map((e) => {
        const loc = e.ville ? lieu(e.ville, e.pays ?? undefined, t.lang) : '';
        const fiche = `/profil/${e.id}`;
        return (
          <article key={e.id} className={`lk${e.matchId ? ' lk-matche' : ''}`}>
            <Link className="lk-media-btn" href={fiche} aria-label={t('likes.viewProfile', { name: e.prenom })}>
              {e.photo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={e.photo} alt={t('pile.photoN', { n: 1, name: e.prenom })} loading="lazy" />
                : <span className="lk-initiale" aria-hidden="true">{e.prenom.charAt(0).toUpperCase() || '♥'}</span>}
            </Link>

            <div className="lk-badges-top">
              <span className={`lk-pill-etat${e.matchId ? ' match' : ''}`}>
                {e.matchId ? <><HeartIcon size={11} /> {t('likes.sentMatch')}</> : t('likes.sentWaiting')}
              </span>
              {e.niveau >= 2 && (
                <span className="lk-pill-verif" title={t(e.niveau >= 3 ? 'vip.idOk' : 'vip.verified2')}>
                  <ShieldIcon size={12} />
                </span>
              )}
            </div>

            <div className="lk-txt">
              <Link className="lk-identite" href={fiche}>
                <b>{e.prenom}{e.age !== null ? `, ${e.age}` : ''}</b>
                {loc && <small><PinIcon size={12} /> {loc}</small>}
              </Link>
              {e.note && <span className="lk-note">« {e.note} »</span>}
              <span className="lk-quotidien">{t('likes.sentOn', { d: quand(e.le, t) })}</span>
              {e.matchId && (
                <Link className="lk-match-lien" href={`/matchs/${e.matchId}`}>
                  <MsgIcon size={15} /> {t('likes.matchBtn')}
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
