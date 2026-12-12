'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { useMontant } from '@/components/Devise';
import { jouer, vibrer } from '@/components/SonsApp';
import { iconeCadeau, imageCadeau, palierCadeau } from '@/lib/cadeaux';
import { annoncerCadeauRecu, cadeauTraite, EVT_ALLER_PUBLICATION, type CadeauRecu } from '@/lib/cadeauxRecus';

const MEMBRE = /^\/(decouvrir|fil|likes|matchs|moi|vip|abonnement|profil)(\/|$)/;
const DUREE_TOAST = 5000;

type Toast = CadeauRecu & { de: string; nom: string; icone: string | null };

/**
 * Cadeaux reçus en direct, quand l'app est ouverte (pages membre) : son de pièce, vibration, et — sauf si le Fil
 * affiche déjà le grand effet (publication à l'écran) ou que la conversation est déjà ouverte (la bulle-cadeau animée
 * est le retour) — un toast léger en bas de l'écran : sticker, « Awa t'a envoyé une Rose », gain. Un tap mène à la
 * source : le Fil (et y remonte à la publication), la conversation, ou Mes likes. Plusieurs cadeaux d'un coup : un
 * toast à la fois. Voir `lib/cadeauxRecus.ts`.
 */
export function CadeauxRecusApp() {
  const path = usePathname();
  const router = useRouter();
  const t = useT();
  const montant = useMontant();
  const estMembre = MEMBRE.test(path);
  const [toast, setToast] = useState<Toast | null>(null);
  const file = useRef<CadeauRecu[]>([]);
  const occupe = useRef(false);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chemin = useRef(path);
  chemin.current = path;

  /** Affiche le cadeau suivant de la file (noms lus via `cadeaux_cible`), puis le retire après `DUREE_TOAST`. */
  const suivant = useCallback(async () => {
    if (occupe.current) return;
    const c = file.current.shift();
    if (!c) return;
    occupe.current = true;
    let de = ''; let nom = ''; let icone: string | null = null;
    try {
      const { data } = await supabaseBrowser().rpc('cadeaux_cible', { p_cible_type: c.cible_type, p_cible_id: c.cible_id });
      const l = ((data ?? []) as { cadeau_id: string; de_prenom: string | null; icone: string; nom: string }[]).find((x) => x.cadeau_id === c.id);
      if (l) { de = l.de_prenom ?? ''; nom = l.nom ?? ''; icone = l.icone ?? null; }
    } catch { /* sans noms : « Quelqu'un t'a envoyé un cadeau » */ }
    setToast({ ...c, de, nom, icone });
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => { setToast(null); occupe.current = false; void suivant(); }, DUREE_TOAST);
  }, []);
  const suivantRef = useRef(suivant);
  suivantRef.current = suivant;

  useEffect(() => {
    if (!estMembre) return;
    const sb = supabaseBrowser();
    let ch: ReturnType<typeof sb.channel> | null = null;
    let annule = false;
    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user || annule) return;
      const moi = user.id;
      const nom = `cadeaux-recus-${moi}`;
      const existants = sb.getChannels().filter((x) => x.topic === `realtime:${nom}`);
      if (existants.length) await Promise.all(existants.map((x) => sb.removeChannel(x)));
      if (annule) return;
      ch = sb.channel(nom)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'cadeaux', filter: `pour_id=eq.${moi}` }, (p) => {
          const c = p.new as CadeauRecu;
          if (c.de_id === moi || !c.id) return;
          jouer('gain');
          vibrer(25);
          annoncerCadeauRecu(c);
          if (cadeauTraite(c.id)) return;
          // La conversation est déjà ouverte : la bulle-cadeau animée est le retour, pas de toast par-dessus.
          if (c.cible_type === 'match' && chemin.current.startsWith(`/matchs/${c.cible_id}`)) return;
          file.current.push(c);
          void suivantRef.current();
        })
        .subscribe();
    })();
    return () => { annule = true; if (ch) void sb.removeChannel(ch); };
  }, [estMembre]);

  // Quitte les pages membre (déconnexion, page publique) : plus rien à afficher.
  useEffect(() => { if (!estMembre) { file.current = []; if (minuteur.current) clearTimeout(minuteur.current); occupe.current = false; setToast(null); } }, [estMembre]);

  function fermer() {
    if (minuteur.current) clearTimeout(minuteur.current);
    setToast(null);
    occupe.current = false;
    void suivant();
  }
  function ouvrir() {
    if (!toast) return;
    if (toast.cible_type === 'story' || toast.cible_type === 'post') {
      if (chemin.current === '/fil' || chemin.current.startsWith('/fil/')) window.dispatchEvent(new CustomEvent(EVT_ALLER_PUBLICATION, { detail: toast.cible_id }));
      else router.push('/fil');
    } else if (toast.cible_type === 'match') router.push(`/matchs/${toast.cible_id}`);
    else router.push('/likes');
    fermer();
  }

  if (typeof document === 'undefined') return null;
  const texte = toast ? t('fil.giftReceivedLine', { name: toast.de || t('fil.someone'), gift: toast.nom || t('fil.giftsN') }) : '';
  return createPortal(
    toast && (
      <>
        <button type="button" className={`cadeau-recu${palierCadeau(toast.prix_xof) === 'prestige' ? ' prestige' : ''}`} onClick={ouvrir}>
          {toast.icone && imageCadeau(toast.icone, 192)
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={imageCadeau(toast.icone, 192)} alt="" width={44} height={44} />
            : <i aria-hidden="true">{iconeCadeau(toast.icone)}</i>}
          <span>
            <b>{texte}</b>
            <small>+{montant(toast.net_destinataire_xof)}</small>
          </span>
        </button>
        <span className="fil-sr" role="status">{t('fil.giftReceivedToast', { name: toast.de || t('fil.someone'), gift: toast.nom || t('fil.giftsN'), x: montant(toast.net_destinataire_xof) })}</span>
      </>
    ),
    document.body,
  );
}
