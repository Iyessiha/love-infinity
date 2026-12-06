'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { BellIcon, CalendarIcon, HeartIcon, MsgIcon, XIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import { supabaseBrowser } from '@/lib/supabase/client';
import { EVT_NOTIFS, prevenirChangement } from '@/lib/compteursNav';
type Cat = 'messages' | 'likes' | 'sorties' | 'compte';
type Notif = { id: string; cat: Cat; titre: string; corps: string; url: string | null; icon: string | null; cree_le: string; lue_le: string | null };
type Icone = ComponentType<{ size?: number }>;
const ICONE: Record<Cat, Icone> = { messages: MsgIcon, likes: HeartIcon, sorties: CalendarIcon, compte: BellIcon };

/**
 * Cloche de l'en-tête de Messages : le centre de notifications du membre (tout ce que `pousser()` a journalisé,
 * même sans abonnement push). Badge = nombre de non lues ; ouvrir la feuille marque tout comme lu.
 * Se rafraîchit quand le service worker reçoit un push, quand la fenêtre reprend le focus et chaque minute.
 * Ouvrir la cloche marque tout comme lu et prévient la barre du bas : la pastille de « Messages » disparaît aussitôt.
 */
export function ClocheNotifs() {
  const t = useT();
  const sb = useRef(supabaseBrowser()).current;
  const [liste, setListe] = useState<Notif[]>([]);
  const [nonLus, setNonLus] = useState(0);
  const [ouvert, setOuvert] = useState(false);
  const [charge, setCharge] = useState(false);
  const [nonLuesAffichees, setNonLuesAffichees] = useState<Set<string>>(new Set());

  const charger = useCallback(async () => {
    const [{ data: l }, { data: n }] = await Promise.all([
      sb.rpc('notifications_liste', { p_limit: 30 }),
      sb.rpc('notifications_non_lues'),
    ]);
    if (l) setListe(l as Notif[]);
    if (typeof n === 'number') setNonLus(n);
    return (l as Notif[] | null) ?? null;
  }, [sb]);

  useEffect(() => {
    void charger();
    const surPush = (e: MessageEvent) => { if (e.data?.type === 'li-notif') void charger(); };
    const surRetour = () => { if (document.visibilityState === 'visible') void charger(); };
    navigator.serviceWorker?.addEventListener('message', surPush);
    window.addEventListener(EVT_NOTIFS, surRetour);
    window.addEventListener('focus', surRetour);
    document.addEventListener('visibilitychange', surRetour);
    const minute = setInterval(surRetour, 60000);
    return () => {
      navigator.serviceWorker?.removeEventListener('message', surPush);
      window.removeEventListener(EVT_NOTIFS, surRetour);
      window.removeEventListener('focus', surRetour);
      document.removeEventListener('visibilitychange', surRetour);
      clearInterval(minute);
    };
  }, [charger]);

  useEffect(() => {
    if (!ouvert) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOuvert(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ouvert]);

  async function ouvrir() {
    setOuvert(true);
    setCharge(true);
    const l = await charger();
    setNonLuesAffichees(new Set((l ?? []).filter((x) => !x.lue_le).map((x) => x.id)));
    setCharge(false);
    // Ouvrir = tout lire ; les pastilles restent affichées jusqu'à la fermeture pour montrer ce qui était nouveau.
    const { data: n } = await sb.rpc('notifications_marquer_lues');
    if (typeof n === 'number') { setNonLus(0); prevenirChangement(); }
  }

  function quand(iso: string) {
    const d = new Date(iso);
    const min = Math.floor((Date.now() - d.getTime()) / 60000);
    if (min < 1) return t('notif.now');
    if (min < 60) return t('notif.minAgo', { n: min });
    if (min < 24 * 60) return t.time(d);
    if (min < 7 * 24 * 60) return t.date(d, { weekday: 'short' });
    return t.date(d, { day: 'numeric', month: 'short' });
  }

  return (
    <>
      <button
        type="button"
        className="mb-ico cloche"
        aria-label={nonLus > 0 ? t('notif.bellN', { n: nonLus }) : t('notif.bell')}
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        onClick={() => (ouvert ? setOuvert(false) : void ouvrir())}
      >
        <BellIcon size={20} />
        {nonLus > 0 && <span className="pt">{nonLus > 9 ? '9+' : nonLus}</span>}
      </button>

      {ouvert && (
        <div className="fil-feuille cloche-feuille" role="dialog" aria-modal="true" aria-label={t('notif.title')} onClick={(e) => { if (e.target === e.currentTarget) setOuvert(false); }}>
          <div className="fil-feuille-in">
            <div className="fil-comp-tete">
              <h2>{t('notif.title')}</h2>
              <button type="button" className="fil-comp-x" aria-label={t('fiche.close')} onClick={() => setOuvert(false)}><XIcon size={18} /></button>
            </div>
            {liste.length === 0 ? (
              <div className="cloche-vide">
                <BellIcon size={30} />
                <b>{charge ? t('notif.loading') : t('notif.emptyT')}</b>
                {!charge && <p>{t('notif.emptyP')}</p>}
              </div>
            ) : (
              <ul className="cloche-liste">
                {liste.map((n) => {
                  const nouveaute = nonLuesAffichees.has(n.id);
                  const Ic = ICONE[n.cat] ?? BellIcon;
                  return (
                    <li key={n.id}>
                      {n.url ? (
                        <Link href={n.url} className={`cloche-item${nouveaute ? ' non-lue' : ''}`} onClick={() => setOuvert(false)}>
                          <Contenu n={n} Ic={Ic} quand={quand(n.cree_le)} />
                        </Link>
                      ) : (
                        <div className={`cloche-item${nouveaute ? ' non-lue' : ''}`}>
                          <Contenu n={n} Ic={Ic} quand={quand(n.cree_le)} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Contenu({ n, Ic, quand }: { n: Notif; Ic: Icone; quand: string }) {
  return (
    <>
      <span className="cloche-ico" aria-hidden="true">
        {n.icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={n.icon} alt="" />
        ) : (
          <Ic size={18} />
        )}
      </span>
      <span className="cloche-txt">
        <b>{n.titre}</b>
        <span>{n.corps}</span>
      </span>
      <small>{quand}</small>
    </>
  );
}
