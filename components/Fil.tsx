'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { SwitchFil } from '@/components/SwitchFil';
import { SelecteurCadeau } from '@/components/SelecteurCadeau';
import { FeuilleRecharge } from '@/components/FeuilleRecharge';
import { useMontant } from '@/components/Devise';
import { catalogueEnMemoire, chargerCatalogue, fixerGains, fixerSolde, gainsEnMemoire, rafraichirGains, soldeEnMemoire, useSolde } from '@/lib/portefeuilleClient';
import { PublierFil } from '@/components/PublierFil';
import { usePresenceEnLigne } from '@/components/PresenceApp';
import { jouer, vibrer } from '@/components/SonsApp';
import { Aujourdhui, type TopLigne } from '@/components/Aujourdhui';
import { ideesDuJour, type Defi } from '@/lib/aujourdhui';
import {
  Check, ChevronRight, CompassIcon, EyeIcon, FlagIcon, FlowerIcon, HeartIcon, MsgIcon, PinIcon,
  PlayIcon, SendIcon, ShareIcon, ShieldIcon, SparklesIcon, TrashIcon,
  VolumeIcon, VolumeOffIcon, WalletIcon, XIcon, GiftIcon,
} from '@/components/Icons';
import { lieu } from '@/lib/pays';
import type { StoryItem } from '@/components/Stories';
import { DUREE_EFFET, formatXof, iconeCadeau, imageCadeau, palierCadeau, type CadeauCatalogue, type Palier } from '@/lib/cadeaux';

export type ItemFil = StoryItem & {
  user_id: string;
  prenom: string;
  est_moi: boolean;
  niveau: number;
  ville?: string | null;
  pays?: string | null;
  age?: number | null;
  avatar?: string | null;
  /** Nombre de « j'aime » de la publication (côté serveur). */
  likes?: number;
  /** Nombre de commentaires de la publication (côté serveur). */
  commentaires?: number;
  /** Vrai si le membre connecté a déjà aimé cette publication. */
  jai_like?: boolean;
  /** Cadeaux déjà offerts sur cette publication : [id, prenom, icone, nom]. */
  cadeaux?: { id: string; de_prenom: string; icone: string; nom: string; est_moi: boolean }[];
  /** Date d'inscription de l'auteur (onglet « Nouveautés » : membres inscrits depuis moins de 14 jours). */
  inscrit_le?: string | null;
};
export type Annonce = { id: string; annonceur: string; titre: string; texte: string | null; media_url: string; media_kind: 'photo' | 'video'; lien: string; cta: string };
type Entree = { type: 'story'; it: ItemFil } | { type: 'pub'; a: Annonce } | { type: 'auj' };
type Onglet = 'pourtoi' | 'pres' | 'nouveautes';
const QUATORZE_JOURS = 14 * 86400000;
const MEME_VILLE = 0;
const MEME_PAYS = 1;
const AILLEURS = 2;
type Commentaire = { id: string; user_id: string; prenom: string; texte: string; created_at: string; est_moi: boolean };
/** Cible d'un signalement depuis le Fil : la publication ou un commentaire. */
type Signal = { cible_type: 'post' | 'commentaire'; cible_id: string; user_id: string; prenom: string };
/** Cadeau vient d'être envoyé : illustration affichée en grand, ampleur selon le palier de prix. */
type CadeauPop = { img?: string; emoji: string; nom: string; palier: Palier; /** Code du cadeau : animation signature à l'envoi (jet qui vole, voiture qui roule…). */ code?: string; recu?: { de: string; xof: number; avant: number | null } };
/** Réactions rapides : on appuie sur la fleur, on glisse vers l'emoji, on relâche. Chacune compte comme une fleur. */
const REACTIONS = ['😍', '🔥', '👏', '✨'] as const;
/** Petits cœurs projetés autour du grand cœur du double-tap (angle et distance réguliers, un peu de variété). */
const ECLATS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
  const d = 64 + ((i * 29) % 40);
  return { dx: Math.round(Math.cos(a) * d), dy: Math.round(Math.sin(a) * d), taille: 11 + ((i * 7) % 8), retard: i * 14 };
});
/** Délai avant l'ouverture du plateau de réactions quand on maintient la fleur. */
const DELAI_REACTIONS = 180;
/** Étincelles de l'overlay (positions déterministes) ; le nombre affiché dépend du palier. */
const ETINCELLES = Array.from({ length: 30 }, (_, i) => ({ left: 6 + ((i * 37) % 88), top: 8 + ((i * 53) % 76), delay: (i * 83) % 800, size: 6 + (i % 4) * 3 }));
const NB_ETINCELLES: Record<Palier, number> = { petit: 6, moyen: 10, grand: 14, xl: 22, prestige: 30 };

const MOTIFS = ['contenu_inapproprie', 'harcelement', 'faux_profil', 'arnaque', 'mineur'] as const;
const CLE: Record<string, string> = { contenu_inapproprie: 'fil.r.contenu', harcelement: 'fil.r.harc', faux_profil: 'fil.r.faux', arnaque: 'fil.r.arnaque', mineur: 'fil.r.mineur' };
const PAS_PUB = 5;

function depuis(d: string, t: ReturnType<typeof useT>) {
  const h = Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 3600000));
  return h < 1 ? t('fil.now') : t('fil.ago', { h });
}

/** Compteur optionnel sous un bouton du rail (masqué si 0) ; saute quand il augmente. */
function RailN({ n }: { n: number }) {
  const precedent = useRef(n);
  const [saute, setSaute] = useState(false);
  useEffect(() => {
    const monte = n > precedent.current;
    precedent.current = n;
    if (!monte) return;
    setSaute(true);
    const id = setTimeout(() => setSaute(false), 450);
    return () => clearTimeout(id);
  }, [n]);
  return n > 0 ? <small className={`fil-rail-n${saute ? ' saute' : ''}`}>{n > 99 ? '99+' : n}</small> : null;
}

/** Nombre qui roule jusqu'à sa valeur (solde, gain) ; `formate` reçoit un nombre entier de FCFA. */
function CompteQuiRoule({ de, a, formate, duree = 700 }: { de: number; a: number; formate: (x: number) => string; duree?: number }) {
  const [v, setV] = useState(de);
  useEffect(() => {
    if (de === a) { setV(a); return; }
    const debut = performance.now();
    let raf = 0;
    const pas = (m: number) => {
      const p = Math.min(1, (m - debut) / duree);
      setV(Math.round(de + (a - de) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(pas);
    };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [de, a, duree]);
  return <>{formate(v)}</>;
}

export function Fil({
  items,
  annonces,
  debut,
  post,
  peutEcrire = true,
  certifie = true,
  solde = null,
  codeParrain,
  maVille = null,
  monPays = null,
}: {
  items: ItemFil[];
  annonces: Annonce[];
  debut?: string;
  /** Ouvre le Fil directement sur cette publication (depuis « Mes publications »). */
  post?: string;
  peutEcrire?: boolean;
  /** Profil certifié (niveau 3) : sinon les cadeaux Prestige sont verrouillés dans le sélecteur. */
  certifie?: boolean;
  /** Solde du portefeuille (FCFA), affiché dans le sélecteur de cadeaux ; `null` si inconnu. */
  solde?: number | null;
  /** Code d'invitation personnel du membre connecté (lib/parrainage) : le bouton « Partager » en fait un lien d'inscription. */
  codeParrain?: string;
  /** Ma ville et mon pays (onglet « Près de moi » : mêmes ville, puis même pays, puis le reste). */
  maVille?: string | null;
  monPays?: string | null;
}) {
  const t = useT();
  const montant = useMontant();
  const enLigne = usePresenceEnLigne();
  const [onglet, setOnglet] = useState<Onglet>('pourtoi');
  const [prefill, setPrefill] = useState<{ texte: string } | null>(null);
  // Les trois onglets trient ou filtrent les publications déjà chargées (aucune requête supplémentaire) :
  // « Pour toi » = ordre du serveur (plus récentes d'abord) ; « Près de moi » = ma ville, puis mon pays, puis le reste ;
  // « Nouveautés » = membres inscrits depuis moins de 14 jours, les plus récents d'abord.
  const norm = (x: string | null | undefined) => (x ?? '').trim().toLowerCase();
  const maVilleN = norm(maVille);
  const monPaysN = norm(monPays);
  const tries: ItemFil[] = onglet === 'pres'
    ? items.map((it) => ({ it, r: norm(it.ville) && norm(it.ville) === maVilleN ? MEME_VILLE : norm(it.pays) && norm(it.pays) === monPaysN ? MEME_PAYS : AILLEURS }))
      .sort((a, b) => a.r - b.r).map((x) => x.it)
    : onglet === 'nouveautes'
      ? items.filter((it) => !it.est_moi && it.inscrit_le && Date.now() - +new Date(it.inscrit_le) < QUATORZE_JOURS)
        .sort((a, b) => +new Date(b.inscrit_le ?? 0) - +new Date(a.inscrit_le ?? 0))
      : items;
  const entrees: Entree[] = [];
  tries.forEach((it, i) => {
    entrees.push({ type: 'story', it });
    if (annonces.length && (i + 1) % PAS_PUB === 0) entrees.push({ type: 'pub', a: annonces[Math.floor(i / PAS_PUB) % annonces.length] });
  });
  // La carte « Aujourd'hui » (sondage, défi, top) s'insère après la première publication, une seule fois, sur « Pour toi »
  // et jamais quand on arrive directement sur une publication précise.
  if (onglet === 'pourtoi' && tries.length >= 2 && !debut && !post) entrees.splice(1, 0, { type: 'auj' });

  const conteneur = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(0);
  const [muet, setMuet] = useState(true);
  const [enPause, setEnPause] = useState(false);
  const [publierOuvert, setPublierOuvert] = useState(false);
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [coeurPulse, setCoeurPulse] = useState<string | null>(null);
  const [info, setInfo] = useState<{ msg: string; lien?: string; aller?: string }>();
  const [signal, setSignal] = useState<Signal | null>(null);
  const [ecrireCible, setEcrireCible] = useState<ItemFil | null>(null);
  const [noteTexte, setNoteTexte] = useState('');
  const [noteEnvoi, setNoteEnvoi] = useState(false);
  const [noteErr, setNoteErr] = useState<string>();
  const [cache, setCache] = useState<Set<string>>(new Set());
  const [compteurs, setCompteurs] = useState<Record<string, { likes: number; commentaires: number; jai_like: boolean }>>({});
  const [cadeauxPost, setCadeauxPost] = useState<Record<string, NonNullable<ItemFil['cadeaux']>>>({});
  const [commentaires, setCommentaires] = useState<{ it: ItemFil; liste: Commentaire[] } | null>(null);
  const [commentaireTexte, setCommentaireTexte] = useState('');
  const [commentaireEnvoi, setCommentaireEnvoi] = useState(false);
  const [cadeauCible, setCadeauCible] = useState<ItemFil | null>(null);
  const [cadeauCatalogue, setCadeauCatalogue] = useState<CadeauCatalogue[] | null>(null);
  // Classement par valeur : le prix fait foi (et non l'ordre saisi par l'admin).
  const [cadeauChoisi, setCadeauChoisi] = useState<string | null>(null);
  const [cadeauMsg, setCadeauMsg] = useState('');
  const [cadeauEnvoi, setCadeauEnvoi] = useState(false);
  const [cadeauErr, setCadeauErr] = useState<string>();
  const [recharge, setRecharge] = useState(false);
  const [cadeauPop, setCadeauPop] = useState<CadeauPop | null>(null);
  const popTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Solde affiché dans le sélecteur de cadeaux : valeur serveur d'emblée, puis partagé avec les autres écrans
  // (lib/portefeuilleClient) — décrémenté dès qu'un cadeau part, ici ou ailleurs.
  const soldeLocal = useSolde();
  useEffect(() => { if (solde !== null && soldeEnMemoire() === null) fixerSolde(solde); }, [solde]);
  // Les gains (cadeaux reçus) ne sont pas passés par le serveur : une lecture discrète à l'ouverture, pour que le montant
  // « d'avant » soit connu quand le premier cadeau arrive.
  useEffect(() => { void rafraichirGains(); }, []);
  // Vues de mes publications (compteur pour tous, prénoms pour les abonnés — même règle que les stories).
  const [vues, setVues] = useState<Record<string, { nb: number; noms: { id: string; prenom: string }[] }>>({});
  const [vuesPour, setVuesPour] = useState<ItemFil | null>(null);
  // Compteurs affichés : valeur serveur (props) jusqu'au premier retour RPC (état local).
  const cpt = (it: ItemFil) => compteurs[it.id] ?? { likes: it.likes ?? 0, commentaires: it.commentaires ?? 0, jai_like: it.jai_like ?? false };
  const cadeauxDe = (it: ItemFil) => cadeauxPost[it.id] ?? it.cadeaux ?? [];
  /** Le média est affiché (première image) : le squelette disparaît. */
  const marquerCharge = (id: string) => setCharges((s) => (s.has(id) ? s : new Set(s).add(id)));
  const prixChoisi = cadeauCatalogue?.find((c) => c.id === cadeauChoisi)?.prix_xof ?? 0;
  /** Traduit un code d'erreur RPC en message ; sinon message par défaut. */
  const codeEnMessage = (code: string, fallback: string) => {
    const m: Record<string, string> = {
      contact_interdit: t('fil.postContact'),
      texte_invalide: t('fil.commentErr'),
      trop_rapide: t('fil.tooFast'),
      compte_inactif: t('c.actionErr'),
      bloque: t('c.actionErr'),
      certification_requise: t('fil.giftVerif'),
    };
    return m[code] ?? fallback;
  };
  const visibles = entrees.filter((e) => e.type !== 'story' || !cache.has(e.it.user_id));
  const router = useRouter();
  const [suppr, setSuppr] = useState<string | null>(null);
  const vus = useRef<Set<string>>(new Set());
  const dernierTap = useRef<{ id: string; ts: number }>({ id: '', ts: 0 });
  // Réactions rapides : plateau ouvert sur la publication `id` (emoji survolé par le doigt), emoji en vol, badge posé sur l'auteur.
  const [reactions, setReactions] = useState<{ id: string; choisi: number | null } | null>(null);
  const appuiFleur = useRef<{ id: string; timer: ReturnType<typeof setTimeout> | null; ouvert: boolean; x: number; y: number } | null>(null);
  const dernierPointer = useRef(0);
  const [emojiVole, setEmojiVole] = useState<{ id: string; emoji: string; x: number; y: number; dx: number; dy: number; cle: number } | null>(null);
  const [recuSur, setRecuSur] = useState<{ id: string; emoji: string } | null>(null);
  // Médias affichés (le squelette de chargement disparaît à la première image) et pastille « N nouvelles publications ».
  const [charges, setCharges] = useState<Set<string>>(new Set());
  const [nouvelles, setNouvelles] = useState(0);
  const vuesNouvelles = useRef<Set<string>>(new Set());
  // Valeurs les plus récentes pour les callbacks Realtime (fermures créées une seule fois).
  const dernier = useRef({ visibles: [] as Entree[], actif: 0, items: [] as ItemFil[] });
  dernier.current = { visibles, actif, items };
  // Gains d'avant le cadeau reçu (Realtime crédite `gains_xof` dans la même transaction que la ligne `cadeaux`).
  const gainsAvant = useRef<number | null>(null);

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    const obs = new IntersectionObserver((ls) => {
      for (const l of ls) {
        if (l.isIntersecting && l.intersectionRatio >= 0.65) {
          setActif(Number((l.target as HTMLElement).dataset.i));
          setEnPause(false);
        }
      }
    }, { root: el, threshold: [0.65] });
    el.querySelectorAll('[data-i]').forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [visibles.length, onglet]);

  // Médias déjà en cache (aucun événement `load` ne partira) : pas de squelette sur une image déjà là.
  useEffect(() => {
    conteneur.current?.querySelectorAll<HTMLImageElement | HTMLVideoElement>('.fil-item[data-id] > img, .fil-item[data-id] > video').forEach((el) => {
      const id = (el.closest('[data-id]') as HTMLElement | null)?.dataset.id;
      const pret = 'complete' in el ? el.complete : el.readyState >= 2;
      if (id && pret) marquerCharge(id);
    });
  }, [visibles.length, onglet]);

  // Arrivée depuis un anneau de story : ouvre le Fil sur la première publication de cet auteur.
  useEffect(() => {
    const el = conteneur.current;
    if (!el || !(debut || post)) return;
    const idx = visibles.findIndex((e) => e.type === 'story' && (post ? e.it.id === post : e.it.user_id === debut));
    if (idx > 0) { el.scrollTop = idx * el.clientHeight; setActif(idx); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    conteneur.current?.querySelectorAll('video').forEach((v) => {
      const i = Number((v.closest('[data-i]') as HTMLElement | null)?.dataset.i);
      v.muted = muet;
      if (i === actif && !enPause) void v.play().catch(() => undefined);
      else v.pause();
    });
    const e = visibles[actif];
    if (!e || e.type === 'auj' || vus.current.has(e.type === 'story' ? e.it.id : e.a.id)) return;
    const sb = supabaseBrowser();
    if (e.type === 'story') {
      vus.current.add(e.it.id);
      if (!e.it.est_moi) void sb.rpc('marquer_story_vue', { p_story: e.it.id }).then(() => undefined);
    } else {
      vus.current.add(e.a.id);
      void sb.rpc('compter_annonce', { p_id: e.a.id, p_type: 'vue' }).then(() => undefined);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif, muet, enPause, onglet]);

  useEffect(() => {
    // Compteurs de mes publications chargés d'emblée, puis rafraîchis quand l'une d'elles passe à l'écran.
    visibles.forEach((e) => { if (e.type === 'story' && e.it.est_moi) void chargerVues(e.it); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const e = visibles[actif];
    if (e?.type === 'story' && e.it.est_moi) void chargerVues(e.it);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif, onglet]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const el = conteneur.current;
      if (!el || visibles.length <= 1) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const suiv = Math.min(visibles.length - 1, actif + 1);
        el.scrollTo({ top: suiv * el.clientHeight, behavior: 'smooth' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prec = Math.max(0, actif - 1);
        el.scrollTo({ top: prec * el.clientHeight, behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [actif, visibles.length, onglet]);

  // Direct (Realtime, migration 0067) : nouvelles publications → pastille en haut ; cadeau reçu → il atterrit sur la
  // publication et le solde roule ; portefeuille modifié → solde partout. La base ne renvoie que ce que le membre a le
  // droit de lire (RLS). Mes propres envois (déjà affichés à l'envoi) sont ignorés.
  useEffect(() => {
    const sb = supabaseBrowser();
    let ch: ReturnType<typeof sb.channel> | null = null;
    let annule = false;
    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user || annule) return;
      const moi = user.id;
      const nom = `fil-${moi}`;
      const existants = sb.getChannels().filter((x) => x.topic === `realtime:${nom}`);
      if (existants.length) await Promise.all(existants.map((x) => sb.removeChannel(x)));
      if (annule) return;
      ch = sb.channel(nom)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'stories' }, (p) => {
          const s = p.new as { id: string; user_id: string; masque: boolean };
          if (s.user_id === moi || s.masque || vuesNouvelles.current.has(s.id)) return;
          if (dernier.current.items.some((it) => it.id === s.id)) return;
          vuesNouvelles.current.add(s.id);
          setNouvelles((n) => n + 1);
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'cadeaux' }, (p) => {
          const c = p.new as { id: string; de_id: string; pour_id: string; cible_type: string; cible_id: string; prix_xof: number; net_destinataire_xof: number };
          if (c.de_id === moi || c.pour_id !== moi) return;
          void recevoirCadeau(c);
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'portefeuilles', filter: `user_id=eq.${moi}` }, (p) => {
          const w = p.new as { solde_xof: number | null; gains_xof: number | null };
          // Crédits (un cadeau part) et gains (un cadeau arrive) vivent dans la même ligne : on suit les deux.
          if (typeof w.solde_xof === 'number') fixerSolde(w.solde_xof);
          if (typeof w.gains_xof !== 'number') return;
          gainsAvant.current = gainsEnMemoire();
          fixerGains(w.gains_xof);
        })
        .subscribe();
    })();
    return () => { annule = true; if (ch) void sb.removeChannel(ch); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // La liste a été rechargée (serveur) : les publications comptées sont maintenant affichées.
  useEffect(() => { setNouvelles(0); vuesNouvelles.current.clear(); }, [items]);

  /**
   * Partager : le lien d'invitation personnel du membre (/inscription?ref=CODE → parrainage, 50 FCFA par inscription
   * vérifiée pour un ambassadeur), avec le pitch de l'app. Partage natif quand l'appareil le propose (WhatsApp, statut…),
   * sinon le lien est copié. Sur ses propres publications photo, la photo voyage avec (Web Share Level 2).
   */
  async function partager(it: ItemFil) {
    const url = `${window.location.origin}/inscription${codeParrain ? `?ref=${encodeURIComponent(codeParrain)}` : ''}`;
    const texte = t('fil.shareText');
    const donnees: ShareData = { title: 'loveinfinity', text: texte, url };
    if (it.est_moi && it.kind === 'photo' && it.url && typeof navigator.canShare === 'function') {
      try {
        const blob = await (await fetch(it.url)).blob();
        const fichier = new File([blob], 'loveinfinity.jpg', { type: blob.type || 'image/jpeg' });
        if (navigator.canShare({ files: [fichier] })) donnees.files = [fichier];
      } catch { /* sans la photo : texte et lien suffisent */ }
    }
    if (typeof navigator.share === 'function') {
      try { await navigator.share(donnees); return; }
      catch (e) { if ((e as DOMException)?.name === 'AbortError') return; } // partage annulé : rien à dire
    }
    try {
      await navigator.clipboard.writeText(`${texte} ${url}`);
      setInfo({ msg: t('fil.shareCopied') });
    } catch { setInfo({ msg: url }); }
  }

  async function supprimer(it: ItemFil) {
    if (suppr !== it.id) { setSuppr(it.id); return; }
    const sb = supabaseBrowser();
    await sb.from('stories').delete().eq('id', it.id);
    if (it.path) await sb.storage.from(it.kind === 'video' ? 'clips' : 'photos').remove([it.path]);
    setSuppr(null);
    router.refresh();
  }

  async function aimer(it: ItemFil, note?: string): Promise<boolean> {
    setInfo(undefined);
    try {
      const r = await fetch('/api/swipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: it.user_id, action: 'like', note }),
      });
      const j = await r.json();
      if (!j.ok) {
        if (note) setNoteErr(j.message ?? t('c.actionErr'));
        else setInfo({ msg: j.message ?? t('c.actionErr'), lien: j.code === 'limite' ? '/abonnement' : undefined });
        return false;
      }
      setLikes((x) => new Set(x).add(it.user_id));
      if (j.match) {
        setInfo({ msg: t('st.match', { name: it.prenom }), lien: j.matchId ? `/matchs/${j.matchId}` : '/matchs' });
      } else {
        setInfo({ msg: t(note ? 'fil.noteSent' : 'fil.liked', { name: it.prenom }) });
      }
      return true;
    } catch {
      if (note) setNoteErr(t('c.netErr'));
      else setInfo({ msg: t('c.netErr') });
      return false;
    }
  }

  async function envoyerNote() {
    if (!ecrireCible || !noteTexte.trim() || noteEnvoi) return;
    setNoteEnvoi(true);
    setNoteErr(undefined);
    const ok = await aimer(ecrireCible, noteTexte.trim());
    setNoteEnvoi(false);
    if (ok) {
      setEcrireCible(null);
      setNoteTexte('');
    }
  }

  function toucherScene(it: ItemFil, e: React.MouseEvent<HTMLElement>) {
    if ((e.target as HTMLElement).closest('button,a')) return;
    const maintenant = Date.now();
    if (!it.est_moi && dernierTap.current.id === it.id && maintenant - dernierTap.current.ts < 320) {
      dernierTap.current = { id: '', ts: 0 };
      // Double-tap : le cœur explose, la fleur compte (compteurs qui sautent), petit son et vibration.
      setCoeurPulse(it.id);
      setTimeout(() => setCoeurPulse((cur) => (cur === it.id ? null : cur)), 700);
      vibrer(10);
      if (!likes.has(it.user_id)) void aimer(it);
      if (!cpt(it).jai_like) { jouer('fleur'); void likerPost(it); }
      return;
    }
    dernierTap.current = { id: it.id, ts: maintenant };
    if (it.kind === 'video') setEnPause((p) => !p);
  }

  /** Like/unlike d'une publication (distinct du like « swipe » envoyé à l'auteur). */
  async function likerPost(it: ItemFil) {
    const actuel = cpt(it);
    // Optimiste
    setCompteurs((c) => ({ ...c, [it.id]: { ...actuel, jai_like: !actuel.jai_like, likes: actuel.likes + (actuel.jai_like ? -1 : 1) } }));
    const { data, error } = await supabaseBrowser().rpc('interagir_post', { p_post: it.id, p_action: actuel.jai_like ? 'unlike' : 'like' });
    if (error) { setCompteurs((c) => ({ ...c, [it.id]: actuel })); return setInfo({ msg: codeEnMessage(error.message, t('c.actionErr')) }); }
    const r = data as unknown as { likes: number; jai_like: boolean };
    setCompteurs((c) => ({ ...c, [it.id]: { likes: r.likes, commentaires: actuel.commentaires, jai_like: r.jai_like } }));
  }

  /** Simple clic sur la fleur (ou touche Entrée / Espace) : like ou unlike, avec le « pop ». */
  function cliquerFleur(it: ItemFil) {
    if (!cpt(it).jai_like) { jouer('fleur'); vibrer(8); }
    void likerPost(it);
  }

  // Réactions rapides : appui maintenu sur la fleur → plateau d'emojis ; on glisse vers l'un et on relâche.
  // Chaque réaction est enregistrée comme une fleur (pas de nouveau compteur côté base) ; l'emoji s'envole vers l'auteur.
  function commencerAppui(it: ItemFil, ev: React.PointerEvent<HTMLButtonElement>) {
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* capture indisponible */ }
    const etat = { id: it.id, timer: null as ReturnType<typeof setTimeout> | null, ouvert: false, x: ev.clientX, y: ev.clientY };
    appuiFleur.current = etat;
    etat.timer = setTimeout(() => {
      if (appuiFleur.current !== etat) return;
      etat.ouvert = true;
      setReactions({ id: it.id, choisi: null });
      vibrer(8);
    }, DELAI_REACTIONS);
  }
  function emojiSous(x: number, y: number): number | null {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const b = el?.closest('[data-emoji]') as HTMLElement | null;
    return b?.dataset.emoji === undefined ? null : Number(b.dataset.emoji);
  }
  function glisserAppui(ev: React.PointerEvent<HTMLButtonElement>) {
    const etat = appuiFleur.current;
    if (!etat || !etat.ouvert) return;
    const c = emojiSous(ev.clientX, ev.clientY);
    setReactions((r) => (r && r.id === etat.id && r.choisi !== c ? { ...r, choisi: c } : r));
  }
  function relacherAppui(it: ItemFil, ev: React.PointerEvent<HTMLButtonElement>) {
    const etat = appuiFleur.current;
    appuiFleur.current = null;
    if (!etat || etat.id !== it.id) return;
    if (etat.timer) clearTimeout(etat.timer);
    // Le « click » natif qui suit ce relâchement ne doit pas recompter (clavier et lecteurs d'écran passent par lui).
    if (!etat.ouvert) { dernierPointer.current = Date.now(); cliquerFleur(it); return; }
    setReactions(null);
    const c = emojiSous(ev.clientX, ev.clientY);
    if (c === null) return; // plateau ouvert mais rien choisi : annulé
    reagir(it, REACTIONS[c]);
  }
  function annulerAppui() {
    const etat = appuiFleur.current;
    appuiFleur.current = null;
    if (etat?.timer) clearTimeout(etat.timer);
    setReactions(null);
  }
  function reagir(it: ItemFil, emoji: string) {
    jouer('react');
    vibrer(8);
    const section = conteneur.current?.querySelector<HTMLElement>(`.fil-item[data-id="${it.id}"]`);
    const bouton = section?.querySelector<HTMLElement>('.fleur');
    const avatar = section?.querySelector<HTMLElement>('.fil-av');
    if (!section || !bouton || !avatar) { void likerPost(it); return; }
    const a = bouton.getBoundingClientRect();
    const b = avatar.getBoundingClientRect();
    const x = a.left + a.width / 2;
    const y = a.top + a.height / 2;
    setEmojiVole({ id: it.id, emoji, x, y, dx: b.left + b.width / 2 - x, dy: b.top + b.height / 2 - y, cle: Date.now() });
  }
  /** L'emoji a atteint l'auteur : la fleur est posée et un petit badge reste un instant près du nom. */
  function emojiArrive(id: string, emoji: string) {
    setEmojiVole(null);
    const it = dernier.current.items.find((x) => x.id === id);
    if (it && !cpt(it).jai_like) void likerPost(it);
    setRecuSur({ id, emoji });
    setTimeout(() => setRecuSur((r) => (r && r.id === id ? null : r)), 1300);
  }

  /** Change d'onglet : on remonte en haut (la carte « Aujourd'hui » et les pubs suivent le nouvel ordre). */
  function changerOnglet(o: Onglet) {
    if (o === onglet) return;
    setOnglet(o);
    setActif(0);
    setEnPause(false);
    setNouvelles(0);
    dernierTap.current = { id: '', ts: 0 };
    conteneur.current?.scrollTo({ top: 0 });
  }

  /** Défi du jour ou idée du Fil vide : le composeur s'ouvre en mode texte avec la phrase déjà commencée. */
  function participer(defi: Defi) {
    setPrefill({ texte: defi.amorce[t.lang === 'en' ? 1 : 0] });
    setPublierOuvert(true);
  }

  /** Top de la semaine sur les publications affichées : fleurs + 3 × cadeaux (un cadeau pèse plus lourd), mes posts exclus. */
  const top: TopLigne[] = items
    .filter((it) => !it.est_moi)
    .map((it) => ({ id: it.id, prenom: it.prenom, age: it.age, avatar: it.avatar, likes: cpt(it).likes, cadeaux: cadeauxDe(it).length }))
    .filter((x) => x.likes + x.cadeaux > 0)
    .sort((a, b) => (b.likes + 3 * b.cadeaux) - (a.likes + 3 * a.cadeaux))
    .slice(0, 3);
  const idees = ideesDuJour();
  const onglets = items.length > 1 ? (
    <div className="fil-onglets" role="tablist" aria-label={t('fil.tabs')}>
      <button type="button" role="tab" aria-selected={onglet === 'pourtoi'} className={onglet === 'pourtoi' ? 'on' : ''} onClick={() => changerOnglet('pourtoi')}>{t('fil.tabPourtoi')}</button>
      <button type="button" role="tab" aria-selected={onglet === 'pres'} className={onglet === 'pres' ? 'on' : ''} onClick={() => changerOnglet('pres')}>{t('fil.tabPres')}</button>
      <button type="button" role="tab" aria-selected={onglet === 'nouveautes'} className={onglet === 'nouveautes' ? 'on' : ''} title={t('fil.tabNouveautesHint')} onClick={() => changerOnglet('nouveautes')}>{t('fil.tabNouveautes')}</button>
    </div>
  ) : null;

  /** Pastille « N nouvelles publications » : on recharge la liste et on remonte tout en haut. */
  function voirNouvelles() {
    setNouvelles(0);
    vuesNouvelles.current.clear();
    conteneur.current?.scrollTo({ top: 0, behavior: 'smooth' });
    router.refresh();
  }

  /** Remonte à une publication du Fil (toast « cadeau reçu ») ; silencieux si elle n'est plus là. */
  function allerA(id: string) {
    const idx = visibles.findIndex((e) => e.type === 'story' && e.it.id === id);
    const el = conteneur.current;
    setInfo(undefined);
    if (idx < 0 || !el) return;
    el.scrollTo({ top: idx * el.clientHeight, behavior: 'smooth' });
  }

  /**
   * Un cadeau vient d'arriver (Realtime, migration 0067) : son de pièce, vibration, sticker posé sur la publication,
   * grande illustration quand elle est à l'écran (sinon toast qui y remonte), solde qui roule.
   */
  async function recevoirCadeau(c: { id: string; cible_type: string; cible_id: string; prix_xof: number; net_destinataire_xof: number }) {
    jouer('gain');
    vibrer(25);
    const { visibles: v, actif: i } = dernier.current;
    // Gains d'avant le cadeau : la base crédite le portefeuille Gains dans la même transaction (événement
    // `portefeuilles` reçu juste avant ou juste après). On reconnaît le crédit à son montant, sinon on part du montant connu.
    const actuel = gainsEnMemoire();
    const precedent = gainsAvant.current;
    const avant = actuel === null || precedent === null ? null : actuel - precedent === c.net_destinataire_xof ? precedent : actuel;
    // Les deux appels possibles (« post » du Fil, « story » de l'anneau) passent par la même fonction, qui rend prénom et cadeau.
    const { data: liste } = await supabaseBrowser().rpc('cadeaux_cible', { p_cible_type: c.cible_type, p_cible_id: c.cible_id });
    type Ligne = { cadeau_id: string; de_prenom: string; icone: string; nom: string; est_moi: boolean };
    const lignes = (liste ?? []) as Ligne[];
    const l = lignes.find((x) => x.cadeau_id === c.id);
    const de = l?.de_prenom || t('fil.someone');
    const nom = l?.nom ?? t('fil.giftsN');
    const icone = l?.icone;
    if (lignes.length) {
      setCadeauxPost((m) => ({ ...m, [c.cible_id]: lignes.map((x) => ({ id: x.cadeau_id, de_prenom: x.de_prenom, icone: x.icone, nom: x.nom, est_moi: x.est_moi })) }));
    }
    const e = v[i];
    if (e && e.type === 'story' && e.it.id === c.cible_id) {
      const palier = palierCadeau(c.prix_xof);
      setCadeauPop({ img: icone ? imageCadeau(icone, 640) : undefined, emoji: iconeCadeau(icone), nom, palier, code: icone ?? undefined, recu: { de, xof: c.net_destinataire_xof, avant } });
      if (popTimer.current) clearTimeout(popTimer.current);
      popTimer.current = setTimeout(() => setCadeauPop(null), Math.max(DUREE_EFFET[palier], 2200));
    } else {
      setInfo({ msg: t('fil.giftReceivedToast', { name: de, gift: nom, x: montant(c.net_destinataire_xof) }), aller: c.cible_id });
    }
    // Le montant exact arrive par l'événement `portefeuilles` ; on le relit aussi (silencieux) au cas où l'événement manque.
    void rafraichirGains();
  }

  async function chargerVues(it: ItemFil) {
    const { data } = await supabaseBrowser().rpc('vues_story', { p_story: it.id });
    const l = (data ?? []) as { nb: number; viewer_id: string | null; prenom: string | null }[];
    setVues((v) => ({ ...v, [it.id]: { nb: Number(l[0]?.nb ?? 0), noms: l.filter((x) => x.viewer_id).map((x) => ({ id: x.viewer_id as string, prenom: x.prenom ?? '' })) } }));
  }

  async function ouvrirCommentaires(it: ItemFil) {
    setCommentaires({ it, liste: [] });
    setCommentaireTexte('');
    const { data, error } = await supabaseBrowser().rpc('post_commentaires_liste', { p_post: it.id });
    if (error) { setCommentaires(null); return setInfo({ msg: t('fil.commentErr') }); }
    setCommentaires({ it, liste: (data ?? []) as Commentaire[] });
  }

  async function envoyerCommentaire(it: ItemFil) {
    const texte = commentaireTexte.trim();
    if (!texte || commentaireEnvoi) return;
    setCommentaireEnvoi(true);
    const { data, error } = await supabaseBrowser().rpc('commenter_post', { p_post: it.id, p_texte: texte });
    setCommentaireEnvoi(false);
    if (error) return setInfo({ msg: codeEnMessage(error.message, t('fil.commentErr')) });
    const r = data as unknown as Commentaire & { commentaires: number };
    setCommentaireTexte('');
    setCommentaires((c) => (c && c.it.id === it.id ? { ...c, liste: [{ id: r.id, user_id: r.user_id, prenom: r.prenom || t('fil.moi'), texte: r.texte, created_at: r.created_at, est_moi: true }, ...c.liste] } : c));
    setCompteurs((c) => ({ ...c, [it.id]: { ...cpt(it), commentaires: r.commentaires } }));
    setInfo({ msg: t('fil.commentSent') });
  }

  async function supprimerCommentaire(id: string, post: string) {
    const { error } = await supabaseBrowser().rpc('supprimer_commentaire', { p_id: id });
    if (error) return setInfo({ msg: t('c.actionErr') });
    setCommentaires((c) => (c && c.it.id === post ? { ...c, liste: c.liste.filter((x) => x.id !== id) } : c));
    setCompteurs((c) => {
      const k = c[post];
      return k ? { ...c, [post]: { ...k, commentaires: Math.max(0, k.commentaires - 1) } } : c;
    });
  }

  function ouvrirCadeau(it: ItemFil) {
    setCadeauCible(it);
    setCadeauChoisi(null);
    setCadeauMsg('');
    setCadeauErr(undefined);
    // Catalogue déjà en mémoire : la feuille s'affiche pleine ; sinon un seul chargement (partagé avec Découvrir et les conversations).
    const deja = catalogueEnMemoire();
    if (deja) { setCadeauCatalogue(deja); return; }
    chargerCatalogue()
      .then(setCadeauCatalogue)
      .catch(() => { setCadeauCible(null); setInfo({ msg: t('fil.giftErr') }); });
  }

  /**
   * Envoi instantané : la feuille se referme, le sticker s'affiche sous la publication et l'effet joue tout de suite ;
   * `envoyer_cadeau` (débit + enregistrement, une seule transaction) tourne en parallèle. Si la base refuse,
   * le sticker disparaît, la feuille se rouvre avec l'explication (et la recharge proposée si le solde manque).
   */
  async function envoyerCadeau() {
    const it = cadeauCible;
    const c = cadeauCatalogue?.find((x) => x.id === cadeauChoisi);
    const mot = cadeauMsg.trim();
    if (!it || !c || cadeauEnvoi) return;
    setCadeauEnvoi(true);
    setCadeauErr(undefined);
    setCadeauCible(null);
    const tmp = `tmp-${Date.now()}`;
    setCadeauxPost((m) => ({ ...m, [it.id]: [...cadeauxDe(it), { id: tmp, de_prenom: t('fil.moi'), icone: c.icone, nom: c.nom, est_moi: true }] }));
    fixerSolde(soldeLocal === null ? null : Math.max(0, soldeLocal - c.prix_xof));
    // Effet « façon TikTok » : l'illustration monte en grand avec halo et étincelles ; plus le cadeau est cher,
    // plus l'effet est ample (plein écran dès 5 000 FCFA, rayons tournants dès 20 000).
    const palier = palierCadeau(c.prix_xof);
    setCadeauPop({ img: imageCadeau(c.icone, 640), emoji: iconeCadeau(c.icone), nom: c.nom, palier, code: c.icone });
    jouer('cadeau');
    vibrer(15);
    if (popTimer.current) clearTimeout(popTimer.current);
    popTimer.current = setTimeout(() => setCadeauPop(null), DUREE_EFFET[palier]);
    const { data, error } = await supabaseBrowser().rpc('envoyer_cadeau', { p_cadeau: c.id, p_pour: it.user_id, p_cible_type: 'post', p_cible_id: it.id, p_message: mot || null });
    setCadeauEnvoi(false);
    if (error) {
      // La base lève des erreurs nommées (SQLSTATE P0001) : le code est dans `message`. Rien n'a été débité.
      setCadeauxPost((m) => ({ ...m, [it.id]: (m[it.id] ?? []).filter((x) => x.id !== tmp) }));
      fixerSolde(soldeLocal);
      setCadeauCible(it); setCadeauChoisi(c.id); setCadeauMsg(mot);
      const code = error.message ?? '';
      if (code === 'solde_insuffisant') return setCadeauErr(t('fil.giftNoBalance'));
      if (code === 'limite_cadeaux' || code === 'plafond_atteint') return setCadeauErr(t('fil.giftLimit'));
      return setCadeauErr(codeEnMessage(code, t('fil.giftErr')));
    }
    const res = data as { id: string; solde_xof?: number };
    // L'identifiant réel remplace l'identifiant provisoire (le push a besoin du vrai) ; le solde exact vient de la base.
    setCadeauxPost((m) => ({ ...m, [it.id]: (m[it.id] ?? []).map((x) => (x.id === tmp ? { ...x, id: res.id } : x)) }));
    if (typeof res.solde_xof === 'number') fixerSolde(res.solde_xof);
    // Push « compte » au destinataire (dédupliqué par `cadeau:<id>`) ; silencieux en cas d'échec.
    void fetch('/api/cadeau/notifier', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: res.id }) }).catch(() => undefined);
    setInfo({ msg: t('fil.giftSent', { name: it.prenom }) });
  }

  async function envoyerSignal(motif: string) {
    const c = signal;
    if (!c) return;
    const sb = supabaseBrowser();
    const { data, error } = await sb.rpc('signaler_contenu', { p_cible_type: c.cible_type, p_cible_id: c.cible_id, p_reason: motif });
    setSignal(null);
    if (error) return setInfo({ msg: t('fil.reportErr') });
    void sb.rpc('bloquer', { p_user: c.user_id }).then(() => undefined);
    if (c.cible_type === 'post') {
      setCache((x) => new Set(x).add(c.user_id));
    } else if ((data as unknown as { masque?: boolean } | null)?.masque) {
      setCommentaires((x) => (x ? { ...x, liste: x.liste.filter((l) => l.id !== c.cible_id) } : x));
    }
    setInfo({ msg: t('fil.reported') });
  }

  if (!visibles.length && items.length > 0) {
    // Onglet vide (« Près de moi » ou « Nouveautés » sans résultat) : on le dit et on propose « Pour toi ».
    return (
      <div className="fil-cadre">
        <div className="fil-haut">
          <SwitchFil actif="fil" surFonce />
          <PublierFil ouvertExterne={publierOuvert} onFermerExterne={() => { setPublierOuvert(false); setPrefill(null); }} prefill={prefill} />
        </div>
        {onglets}
        <div className="fil-vide">
          <div className="fil-vide-carte">
            <span className="fil-vide-ico" aria-hidden="true"><CompassIcon size={28} /></span>
            <h1>{onglet === 'pres' ? t('fil.tabVidePres') : t('fil.tabVideNouveautes')}</h1>
            <p>{onglet === 'pres' ? t('fil.tabVidePresText') : t('fil.tabVideNouveautesText')}</p>
            <div className="fil-vide-actions">
              <button type="button" className="fil-cta-or" onClick={() => changerOnglet('pourtoi')}>
                {t('fil.tabVideCta')}
              </button>
              <Link className="fil-cta-ghost" href="/decouvrir">
                <CompassIcon size={18} /> {t('fil.emptyExplore')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!visibles.length) {
    return (
      <div className="fil-cadre">
        <div className="fil-haut">
          <SwitchFil actif="fil" surFonce />
          <PublierFil ouvertExterne={publierOuvert} onFermerExterne={() => { setPublierOuvert(false); setPrefill(null); }} prefill={prefill} />
        </div>
        <div className="fil-vide">
          <div className="fil-vide-carte">
            <span className="fil-vide-ico" aria-hidden="true"><SparklesIcon size={28} /></span>
            <h1>{t('fil.emptyTitle')}</h1>
            <p>{t('fil.emptyText')}</p>
            <div className="fil-vide-tags" aria-hidden="true">
              <span><ShieldIcon size={13} /> {t('fil.tagVerif')}</span>
              <span>{t('fil.tagMedia')}</span>
              <span>{t('fil.tagTexte')}</span>
            </div>
            {/* Idées pour se lancer : la phrase est déjà commencée dans le composeur. */}
            <div className="fil-idees">
              <small className="fil-idees-titre">{t('fil.emptyIdeas')}</small>
              <div className="fil-idees-liste">
                {idees.map((d) => (
                  <button key={d.emoji} type="button" className="fil-idee" onClick={() => participer(d)}>
                    <i aria-hidden="true">{d.emoji}</i> {d.titre[t.lang === 'en' ? 1 : 0]}
                  </button>
                ))}
              </div>
              <small className="fil-idees-hint">{t('fil.emptyIdeasHint')}</small>
            </div>
            <div className="fil-vide-actions">
              <button type="button" className="fil-cta-or" onClick={() => setPublierOuvert(true)}>
                {t('fil.emptyCta')}
              </button>
              <Link className="fil-cta-ghost" href="/decouvrir">
                <CompassIcon size={18} /> {t('fil.emptyExplore')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fil-cadre">
      <div className="fil-haut">
        <SwitchFil actif="fil" surFonce />
        <PublierFil ouvertExterne={publierOuvert} onFermerExterne={() => { setPublierOuvert(false); setPrefill(null); }} prefill={prefill} />
      </div>
      {onglets}

      <div className="fil" ref={conteneur}>
        {visibles.map((e, i) => (
          <section
            key={e.type === 'story' ? e.it.id : e.type === 'auj' ? 'auj' : `${e.a.id}-${i}`}
            className={e.type === 'auj' ? 'fil-item fil-auj' : 'fil-item'}
            data-i={i}
            data-id={e.type === 'story' ? e.it.id : undefined}
            onClick={e.type === 'story' ? (ev) => toucherScene(e.it, ev) : undefined}
          >
            {e.type === 'story' ? (
              <>
                {e.it.kind === 'texte' ? (
                  <div className={`fil-texte st-fond f${e.it.fond ?? 0}`}><p>{e.it.texte}</p></div>
                ) : (
                  <>
                    {e.it.kind === 'video' ? (
                      <video
                        src={e.it.url}
                        loop
                        muted={muet}
                        playsInline
                        preload={Math.abs(i - actif) <= 1 ? 'auto' : 'none'}
                        onLoadedData={() => marquerCharge(e.it.id)}
                        onError={() => marquerCharge(e.it.id)}
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={e.it.url}
                        alt=""
                        loading={Math.abs(i - actif) <= 1 ? 'eager' : 'lazy'}
                        onLoad={() => marquerCharge(e.it.id)}
                        onError={() => marquerCharge(e.it.id)}
                      />
                    )}
                    {/* Squelette jusqu'à la première image (après le média dans le DOM : il passe au-dessus de son fond noir) ;
                        en cas d'erreur on le retire aussi, on ne reste pas sur un shimmer. */}
                    {!charges.has(e.it.id) && <div className="fil-squelette" aria-hidden="true" />}
                  </>
                )}

                <div className="fil-degrade-haut" />
                <div className="fil-degrade" />

                {e.it.kind === 'video' && i === actif && enPause && (
                  <span className="fil-pause-badge" aria-hidden="true"><PlayIcon size={28} /></span>
                )}
                {coeurPulse === e.it.id && (
                  <span className="fil-coeur-pop" aria-hidden="true">
                    <HeartIcon size={76} filled />
                    <span className="fil-coeur-etagere">
                      {ECLATS.map((c, k) => (
                        <i key={k} style={{ '--dx': `${c.dx}px`, '--dy': `${c.dy}px`, animationDelay: `${c.retard}ms` } as React.CSSProperties}><HeartIcon size={c.taille} filled /></i>
                      ))}
                    </span>
                  </span>
                )}

                <div className="fil-bas">
                  {/* Avatar + nom : ouvre le profil de l'auteur (le sien renvoie vers /moi). */}
                  <Link className="fil-auteur fil-auteur-lien" href={e.it.est_moi ? '/moi' : `/profil/${e.it.user_id}`} aria-label={t('fil.viewProfile', { name: e.it.prenom })}>
                    <span className="fil-av" aria-hidden="true">
                      {e.it.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.it.avatar} alt="" />
                      ) : (
                        e.it.prenom.trim().charAt(0).toUpperCase() || '♥'
                      )}
                      {enLigne.has(e.it.user_id) && <i className="fil-av-online" />}
                      {recuSur?.id === e.it.id && <i className="fil-av-reaction">{recuSur.emoji}</i>}
                    </span>
                    <div className="fil-auteur-txt">
                      <b>
                        <span>{e.it.prenom}{e.it.age ? `, ${e.it.age}` : ''}</span>
                        {e.it.niveau >= 2 && (
                          <span className="fil-badge">
                            <ShieldIcon size={12} /> {e.it.niveau >= 3 ? t('fil.id') : t('badge.verif2')}
                          </span>
                        )}
                      </b>
                      <small className="fil-meta">
                        {lieu(e.it.ville ?? '', e.it.pays ?? undefined, t.lang) && (
                          <span className="fil-meta-lieu"><PinIcon size={12} />{lieu(e.it.ville ?? '', e.it.pays ?? undefined, t.lang)} · </span>
                        )}
                        {depuis(e.it.created_at, t)}
                      </small>
                    </div>
                    <span className="fil-profil-ico" aria-hidden="true"><ChevronRight size={20} /></span>
                  </Link>
                  {e.it.legende && <p className="fil-legende">{e.it.legende}</p>}
                  {cadeauxDe(e.it).length > 0 && (
                    <div className="fil-cadeaux" aria-label={t.n('fil.giftsN', cadeauxDe(e.it).length)}>
                      {cadeauxDe(e.it).map((c) => (
                        <span key={c.id} className="fil-cadeau" title={t('fil.giftFrom', { name: c.est_moi ? t('fil.moi') : c.de_prenom })}>
                          {imageCadeau(c.icone)
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={imageCadeau(c.icone)} alt="" width={20} height={20} />
                            : <i aria-hidden="true">{iconeCadeau(c.icone)}</i>}
                          {' '}{c.nom} · {c.est_moi ? t('fil.moi') : c.de_prenom}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {e.it.est_moi ? (
                  <div className="fil-rail">
                    <button
                      type="button"
                      className={vuesPour?.id === e.it.id ? 'on' : ''}
                      aria-label={t.n('st.viewsN', vues[e.it.id]?.nb ?? 0)}
                      title={t('st.seenBy')}
                      onClick={() => { setVuesPour((v) => (v?.id === e.it.id ? null : e.it)); if (!vues[e.it.id]) void chargerVues(e.it); }}
                    >
                      <EyeIcon size={24} />
                      <RailN n={vues[e.it.id]?.nb ?? 0} />
                    </button>
                    <span className="fil-rail-stat fleur" aria-label={t.n('fil.likesN', cpt(e.it).likes)}><FlowerIcon filled size={24} /><RailN n={cpt(e.it).likes} /></span>
                    <button
                      type="button"
                      className={commentaires?.it.id === e.it.id ? 'on' : ''}
                      aria-label={t('fil.comments')}
                      onClick={() => void ouvrirCommentaires(e.it)}
                    >
                      <MsgIcon size={24} />
                      <RailN n={cpt(e.it).commentaires} />
                    </button>
                    <button type="button" aria-label={t('fil.share')} title={t('fil.share')} onClick={() => void partager(e.it)}>
                      <ShareIcon size={22} />
                    </button>
                    {e.it.kind === 'video' && (
                      <button type="button" aria-label={muet ? t('fil.unmute') : t('fil.mute')} onClick={() => setMuet((m) => !m)}>
                        {muet ? <VolumeOffIcon size={22} /> : <VolumeIcon size={22} />}
                      </button>
                    )}
                    <button
                      type="button"
                      className={suppr === e.it.id ? 'danger on' : ''}
                      aria-label={t('fil.del')}
                      title={suppr === e.it.id ? t('fil.confirmDel') : t('fil.del')}
                      onClick={() => void supprimer(e.it)}
                    >
                      {suppr === e.it.id ? <Check size={20} /> : <TrashIcon size={21} />}
                    </button>
                  </div>
                ) : (
                  <div className="fil-rail">
                    {/* Like social de la publication = une fleur ; le cœur rouge reste le like dating (double-tap). */}
                    <button
                      type="button"
                      className={`fleur${cpt(e.it).jai_like ? ' on' : ''}`}
                      aria-label={t('fil.flower')}
                      aria-pressed={cpt(e.it).jai_like}
                      title={t('fil.reactHint')}
                      onPointerDown={(ev) => commencerAppui(e.it, ev)}
                      onPointerMove={glisserAppui}
                      onPointerUp={(ev) => relacherAppui(e.it, ev)}
                      onPointerCancel={annulerAppui}
                      onLostPointerCapture={() => { if (appuiFleur.current) annulerAppui(); }}
                      onClick={() => { if (Date.now() - dernierPointer.current > 600) cliquerFleur(e.it); }}
                    >
                      <FlowerIcon filled={cpt(e.it).jai_like} size={26} />
                      <RailN n={cpt(e.it).likes} />
                      {reactions?.id === e.it.id && (
                        <span className="fil-reactions" aria-hidden="true">
                          <small>{t('fil.reactSlide')}</small>
                          <span className="fil-reactions-emo">
                            {REACTIONS.map((emo, k) => (
                              <i key={emo} data-emoji={k} className={reactions.choisi === k ? 'choisi' : ''}>{emo}</i>
                            ))}
                          </span>
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      className={commentaires?.it.id === e.it.id ? 'on' : ''}
                      aria-label={t('fil.comments')}
                      onClick={() => void ouvrirCommentaires(e.it)}
                    >
                      <MsgIcon size={24} />
                      <RailN n={cpt(e.it).commentaires} />
                    </button>
                    <button type="button" aria-label={t('fil.share')} title={t('fil.share')} onClick={() => void partager(e.it)}>
                      <ShareIcon size={22} />
                    </button>
                    <button
                      type="button"
                      aria-label={t('fil.gift')}
                      onClick={() => void ouvrirCadeau(e.it)}
                    >
                      <GiftIcon size={24} />
                      <RailN n={cadeauxDe(e.it).length} />
                    </button>
                    <button
                      type="button"
                      aria-label={t('fil.write')}
                      onClick={() => { setEcrireCible(e.it); setNoteTexte(''); setNoteErr(undefined); }}
                    >
                      <SendIcon size={22} />
                    </button>
                    {e.it.kind === 'video' && (
                      <button type="button" aria-label={muet ? t('fil.unmute') : t('fil.mute')} onClick={() => setMuet((m) => !m)}>
                        {muet ? <VolumeOffIcon size={22} /> : <VolumeIcon size={22} />}
                      </button>
                    )}
                    <button type="button" aria-label={t('fil.report')} onClick={() => setSignal({ cible_type: 'post', cible_id: e.it.id, user_id: e.it.user_id, prenom: e.it.prenom })}>
                      <FlagIcon size={20} />
                    </button>
                  </div>
                )}
              </>
            ) : e.type === 'auj' ? (
              <Aujourdhui actif={i === actif} top={top} onParticiper={participer} onOuvrir={allerA} />
            ) : (
              <>
                {e.a.media_kind === 'video' ? (
                  <video src={e.a.media_url} loop muted={muet} playsInline preload="metadata" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.a.media_url} alt="" loading="lazy" />
                )}
                <div className="fil-degrade-haut" />
                <div className="fil-degrade" />
                <span className="fil-sponsor">{t('fil.sponsored')}</span>
                <div className="fil-bas">
                  <b>{e.a.annonceur}</b>
                  <p>{e.a.titre}</p>
                  {e.a.texte && <small>{e.a.texte}</small>}
                  <a
                    className="fil-ecrire pub"
                    href={e.a.lien}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    onClick={() => void supabaseBrowser().rpc('compter_annonce', { p_id: e.a.id, p_type: 'clic' }).then(() => undefined)}
                  >
                    {e.a.cta}
                  </a>
                </div>
              </>
            )}
          </section>
        ))}
      </div>

      {typeof document !== 'undefined' && createPortal(
        <>
          {cadeauPop && (
            <div className={`fil-cadeau-pop ${cadeauPop.palier}`} data-cadeau={cadeauPop.code} aria-hidden="true">
              {(cadeauPop.palier === 'xl' || cadeauPop.palier === 'prestige') && <span className="fil-cadeau-rays" />}
              {cadeauPop.palier === 'petit' ? null : <span className="fil-cadeau-halo" />}
              {ETINCELLES.slice(0, NB_ETINCELLES[cadeauPop.palier]).map((e, i) => (
                <i key={i} style={{ left: `${e.left}%`, top: `${e.top}%`, width: e.size, height: e.size, animationDelay: `${e.delay}ms` }} />
              ))}
              <span className="fil-cadeau-img">
                {cadeauPop.img
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={cadeauPop.img} alt="" />
                  : <i>{cadeauPop.emoji}</i>}
              </span>
              <b>{cadeauPop.nom}</b>
              {cadeauPop.recu && (
                <span className="fil-cadeau-recu">
                  <small>{t('fil.giftReceivedFrom', { name: cadeauPop.recu.de })}</small>
                  <b className="fil-cadeau-gain"><CompteQuiRoule de={0} a={cadeauPop.recu.xof} formate={(x) => `+${montant(x)}`} /></b>
                  <small className="fil-cadeau-solde">
                    {t('fil.walletNow', { x: '' })}<CompteQuiRoule de={cadeauPop.recu.avant ?? 0} a={(cadeauPop.recu.avant ?? 0) + cadeauPop.recu.xof} formate={montant} />
                  </small>
                </span>
              )}
            </div>
          )}
          {cadeauPop?.recu && (
            <span className="fil-sr" role="status">{t('fil.giftReceivedToast', { name: cadeauPop.recu.de, gift: cadeauPop.nom, x: montant(cadeauPop.recu.xof) })}</span>
          )}
          {nouvelles > 0 && (
            <div className="fil-nouvelles" role="status">
              <i aria-hidden="true" />
              <span>{t.n('fil.newPosts', nouvelles)}</span>
              <button type="button" onClick={voirNouvelles}>{t('fil.see')}</button>
            </div>
          )}
          {emojiVole && (
            <span
              key={emojiVole.cle}
              className="fil-emoji-vole"
              aria-hidden="true"
              style={{ left: emojiVole.x, top: emojiVole.y }}
              ref={(el) => {
                if (!el || el.dataset.vole) return;
                el.dataset.vole = '1';
                const { dx, dy, emoji, id } = emojiVole;
                const fin = () => emojiArrive(id, emoji);
                if (typeof el.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { fin(); return; }
                // Arc vers l'avatar de l'auteur : on grossit en montant, on rétrécit en arrivant.
                el.animate(
                  [
                    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
                    { transform: `translate(calc(-50% + ${Math.round(dx * 0.5)}px), calc(-50% + ${Math.round(dy * 0.5) - 70}px)) scale(1.6)`, opacity: 1, offset: 0.45 },
                    { transform: `translate(calc(-50% + ${Math.round(dx)}px), calc(-50% + ${Math.round(dy)}px)) scale(.4)`, opacity: 0 },
                  ],
                  { duration: 700, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' },
                ).onfinish = fin;
              }}
            >{emojiVole.emoji}</span>
          )}
          {info && (
            <div className="fil-info" role="status">
              {info.msg}
              {info.lien && <> <Link href={info.lien}>{t('fil.open')}</Link></>}
              {info.aller && <> <button type="button" className="fil-info-lien" onClick={() => allerA(String(info.aller))}>{t('fil.see')}</button></>}
              <button type="button" aria-label={t('st.close')} onClick={() => setInfo(undefined)}>×</button>
            </div>
          )}

          {ecrireCible && (
            <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('msg.dialog', { name: ecrireCible.prenom })} onClick={() => setEcrireCible(null)}>
              <div className="fil-feuille-in fil-composer" onClick={(ev) => ev.stopPropagation()}>
                <div className="fil-comp-tete">
                  <h2>{t('msg.title', { name: ecrireCible.prenom })}</h2>
                  <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={() => setEcrireCible(null)}><XIcon size={18} /></button>
                </div>
                <p className="fil-comp-hint">{t('msg.explain', { name: ecrireCible.prenom })}</p>
                {!peutEcrire ? (
                  <>
                    <div className="alert" role="alert">{t('msg.needVerif')}</div>
                    <Link className="cta" href="/verification">{t('msg.verifyCta')}</Link>
                  </>
                ) : (
                  <>
                    <div className="fil-champ-wrap">
                      <textarea
                        value={noteTexte}
                        maxLength={280}
                        rows={3}
                        placeholder={t('msg.ph', { name: ecrireCible.prenom })}
                        aria-label={t('msg.yours')}
                        autoFocus
                        onChange={(ev) => setNoteTexte(ev.target.value)}
                      />
                      <small>{noteTexte.length}/280</small>
                    </div>
                    <div className="pastilles" aria-label={t('msg.ideas')}>
                      {[
                        t('msg.i1', { name: ecrireCible.prenom }),
                        t('msg.i2b', { name: ecrireCible.prenom }),
                        ecrireCible.ville ? t('msg.i3', { city: ecrireCible.ville.split(',')[0] }) : t('msg.i3b'),
                      ].map((idee) => (
                        <button key={idee} type="button" className="pastille" onClick={() => setNoteTexte(idee)}>{idee}</button>
                      ))}
                    </div>
                    {noteErr && <div className="alert" role="alert">{noteErr}</div>}
                    <div className="fil-comp-actions">
                      <button type="button" className="annule" onClick={() => setEcrireCible(null)}>{t('fil.cancel')}</button>
                      <button type="button" className="fil-publier" disabled={noteEnvoi || !noteTexte.trim()} onClick={() => void envoyerNote()}>
                        <SendIcon size={17} /> {noteEnvoi ? t('msg.sending') : t('msg.send')}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {commentaires && (() => {
            const it = commentaires.it;
            return (
              <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('fil.comments')} onClick={() => setCommentaires(null)}>
                <div className="fil-feuille-in fil-commentaires" onClick={(ev) => ev.stopPropagation()}>
                  <div className="fil-comp-tete">
                    <h2>{t('fil.comments')} · {it.prenom}</h2>
                    <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={() => setCommentaires(null)}><XIcon size={18} /></button>
                  </div>
                  <div className="fil-comm-liste">
                    {commentaires.liste.length === 0 && <p className="fil-comm-vide">{t('fil.commentNone')}</p>}
                    {commentaires.liste.map((c) => (
                      <div key={c.id} className={`fil-comm${c.est_moi ? ' moi' : ''}`}>
                        <b>{c.est_moi ? t('fil.moi') : c.prenom}</b>
                        <p>{c.texte}</p>
                        <div className="fil-comm-actions">
                          <small>{depuis(c.created_at, t)}</small>
                          {c.est_moi && (
                            <button
                              type="button"
                              className={suppr === c.id ? 'danger on' : ''}
                              aria-label={t('fil.commentDel')}
                              title={suppr === c.id ? t('fil.confirmDel') : t('fil.commentDel')}
                              onClick={() => (suppr === c.id ? void supprimerCommentaire(c.id, it.id) : setSuppr(c.id))}
                            >
                              {suppr === c.id ? <Check size={14} /> : <TrashIcon size={15} />}
                            </button>
                          )}
                          {!c.est_moi && (
                            <button type="button" aria-label={t('fil.report')} title={t('fil.report')} onClick={() => setSignal({ cible_type: 'commentaire', cible_id: c.id, user_id: c.user_id, prenom: c.prenom })}>
                              <FlagIcon size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="fil-champ-wrap">
                    <textarea
                      value={commentaireTexte}
                      maxLength={300}
                      rows={2}
                      placeholder={t('fil.commentPh')}
                      aria-label={t('fil.comment')}
                      onChange={(ev) => setCommentaireTexte(ev.target.value)}
                    />
                    <small>{commentaireTexte.length}/300</small>
                  </div>
                  <div className="fil-comp-actions">
                    <button type="button" className="annule" onClick={() => setCommentaires(null)}>{t('fil.cancel')}</button>
                    <button type="button" className="fil-publier" disabled={commentaireEnvoi || !commentaireTexte.trim()} onClick={() => void envoyerCommentaire(it)}>
                      <SendIcon size={17} /> {commentaireEnvoi ? t('msg.sending') : t('fil.comment')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {vuesPour && (() => {
            const v = vues[vuesPour.id] ?? { nb: 0, noms: [] };
            return (
              <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('st.seenBy')} onClick={() => setVuesPour(null)}>
                <div className="fil-feuille-in" onClick={(ev) => ev.stopPropagation()}>
                  <div className="fil-comp-tete">
                    <h2>{t.n('st.viewsN', v.nb)}</h2>
                    <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={() => setVuesPour(null)}><XIcon size={18} /></button>
                  </div>
                  {v.nb === 0 && <p>{t('st.noViews')}</p>}
                  {v.noms.length > 0 && (
                    <ul className="fil-vues-liste">
                      {v.noms.map((n) => <li key={n.id}>{n.prenom}</li>)}
                    </ul>
                  )}
                  {v.nb > 0 && v.noms.length === 0 && <Link className="cta" style={{ height: 46, fontSize: 15 }} href="/abonnement">{t('st.premiumSee')}</Link>}
                </div>
              </div>
            );
          })()}

          {cadeauCible && (
            <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('fil.gift')} onClick={() => setCadeauCible(null)}>
              <div className="fil-feuille-in" onClick={(ev) => ev.stopPropagation()}>
                <div className="fil-comp-tete">
                  <h2>{t('fil.giftTitle', { name: cadeauCible.prenom })}</h2>
                  <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={() => setCadeauCible(null)}><XIcon size={18} /></button>
                </div>
                <SelecteurCadeau catalogue={cadeauCatalogue} choisi={cadeauChoisi} onChoisir={setCadeauChoisi} verifie={certifie} />
                <div className="fil-champ-wrap">
                  <textarea
                    value={cadeauMsg}
                    maxLength={120}
                    rows={2}
                    placeholder={t('fil.giftPh')}
                    aria-label={t('fil.giftPh')}
                    onChange={(ev) => setCadeauMsg(ev.target.value)}
                  />
                  <small>{cadeauMsg.length}/120</small>
                </div>
                <div className="pastilles" aria-label={t('msg.ideas')}>
                  <button type="button" className="pastille" onClick={() => setCadeauMsg(t('fil.giftPh2'))}>{t('fil.giftPh2')}</button>
                  <button type="button" className="pastille" onClick={() => setCadeauMsg(t('fil.giftPh3'))}>{t('fil.giftPh3')}</button>
                </div>
                {cadeauErr && (
                  <div className="alert" role="alert">
                    {cadeauErr}{' '}
                    {cadeauErr === t('fil.giftNoBalance') && <button type="button" className="lien-bouton" onClick={() => setRecharge(true)}>{t('fil.giftOk')}</button>}
                  </div>
                )}
                {/* Solde connu : rappelé ici, en rouge si le cadeau choisi le dépasse — et la recharge proposée sur place. */}
                {soldeLocal !== null && (
                  <p className={`fil-solde${prixChoisi > soldeLocal ? ' court' : ''}`}>
                    <WalletIcon size={15} /> {t('fil.balance', { x: montant(soldeLocal) })}
                    {' '}· {prixChoisi > soldeLocal ? <button type="button" className="lien-bouton" onClick={() => setRecharge(true)}>{t('rc.short', { x: montant(prixChoisi - soldeLocal) })}</button> : <Link href="/moi/portefeuille">{t('fil.giftOk')}</Link>}
                  </p>
                )}
                <p>{t('fil.giftNote', { name: cadeauCible.prenom })}</p>
                <div className="fil-comp-actions">
                  <button type="button" className="annule" onClick={() => setCadeauCible(null)}>{t('fil.cancel')}</button>
                  {prixChoisi > (soldeLocal ?? 0) && soldeLocal !== null
                    ? <button type="button" className="fil-publier" onClick={() => setRecharge(true)}><WalletIcon size={17} /> {t('fil.giftOk')}</button>
                    : (
                      <button
                        type="button"
                        className="fil-publier"
                        disabled={!cadeauChoisi || cadeauEnvoi}
                        onClick={() => void envoyerCadeau()}
                      >
                        <GiftIcon size={17} /> {cadeauChoisi ? t('fil.giftSend', { x: montant(prixChoisi) }) : t('fil.gift')}
                      </button>
                    )}
                </div>
              </div>
            </div>
          )}

          {recharge && <FeuilleRecharge manque={prixChoisi > (soldeLocal ?? 0) ? prixChoisi - (soldeLocal ?? 0) : undefined} onClose={() => setRecharge(false)} />}

          {signal && (
            <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('fil.report')} onClick={() => setSignal(null)}>
              <div className="fil-feuille-in" onClick={(ev) => ev.stopPropagation()}>
                <h2>{signal.cible_type === 'commentaire' ? t('fil.reportCommentTitle', { name: signal.prenom }) : t('fil.reportTitle', { name: signal.prenom })}</h2>
                {MOTIFS.map((m) => <button key={m} type="button" onClick={() => void envoyerSignal(m)}>{t(CLE[m])}</button>)}
                <p>{t('fil.reportNote')}</p>
                <button type="button" className="annule" onClick={() => setSignal(null)}>{t('fil.cancel')}</button>
              </div>
            </div>
          )}
        </>,
        document.body,
      )}
    </div>
  );
}
