'use client';
import Link from 'next/link';
import {
  CalendarIcon, ChevronLeft, ChevronRight, FlagIcon, GiftIcon, HeartIcon, ImageIcon,
  MicIcon, SendIcon, ShieldIcon, UserIcon, XIcon,
} from '@/components/Icons';
import '@/app/membre.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabaseBrowser } from '@/lib/supabase/client';
import { prevenirChangement } from '@/lib/compteursNav';
import { useT } from '@/components/I18n';
import { AUTO } from '@/lib/auto';
import { FicheProfil } from '@/components/FicheProfil';
import type { Carte } from '@/components/Pile';
import { usePresenceEnLigne } from '@/components/PresenceApp';
import { PhotoChat, Vocal, formatAudio, reduirePhoto } from '@/components/MediaChat';
import { FeuilleCadeau } from '@/components/FeuilleCadeau';
import { CadeauPop, useCadeauPop } from '@/components/CadeauPop';
import { catalogueEnMemoire, chargerCatalogue, fixerSolde } from '@/lib/portefeuilleClient';
import { iconeCadeau, imageCadeau, palierCadeau } from '@/lib/cadeaux';

export type Msg = { id: string; sender_id: string; body: string; created_at: string; read_at: string | null; reply_to?: string | null; deleted_at?: string | null; edited_at?: string | null; media_path?: string | null; media_type?: 'audio' | 'image' | null; media_ms?: number | null; cadeau_id?: string | null; etat?: 'envoi' | 'echec' };
type InfoCadeau = { code: string; nom: string };
type Reac = { message_id: string; user_id: string; emoji: string };

const COLS = 'id,sender_id,body,created_at,read_at,reply_to,deleted_at,edited_at,media_path,media_type,media_ms,cadeau_id';
const RAISONS = ['faux_profil', 'arnaque', 'harcelement', 'contenu_inapproprie', 'mineur', 'autre'];
const ERREURS: Record<string, string> = { verification_requise: 'e.verif', trop_vite: 'e.fast', indisponible: 'e.gone', compte_inactif: 'e.inactive', contact_externe: 'e.contact', contenu_interdit: 'e.scam', premium_requis: 'e.premium' };
const ERR_SORTIE: Record<string, string> = { date_invalide: 'e.soDate', deja_propose: 'e.soDup', donnees_invalides: 'e.soData', deja_traite: 'e.soDone' };
type Sortie = { id: string; proposeur: string; type: string; lieu: string; quand: string; note: string | null; statut: string; bilan_proposeur: string | null; bilan_autre: string | null };
const TYPES_SORTIE = ['cafe', 'restaurant', 'bar', 'balade', 'evenement', 'autre'];
const REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🔥'];
const EMOJIS = ['😊', '😂', '😍', '🥰', '😘', '😉', '🙂', '😅', '🤗', '🥹', '😎', '🤩', '👍', '🙏', '👏', '🔥', '❤️', '💕', '✨', '🌹', '☕', '🎶', '🌴', '🎉'];
const JEUX_Q = ['q1', 'q2', 'q3', 'q4'] as const;
const JEUX_KEYS: Record<string, string> = { q1: 'chat.gameQ1', q2: 'chat.gameQ2', q3: 'chat.gameQ3', q4: 'chat.gameQ4' };

function parseJeuMsg(body: string): { kind: 'JEU' | 'REP'; qKey: string; ans: string } | null {
  const m = body.match(/^🎲(JEU|REP)\|([^|]+)\|([\s\S]+)$/);
  if (!m) return null;
  return { kind: m[1] as 'JEU' | 'REP', qKey: m[2], ans: m[3] };
}

export function Chat({
  matchId,
  moi,
  prenom,
  autreId,
  initial,
  photo,
  depuis,
  premium,
  traduction,
  certifie = true,
  profilAutre,
  commun,
}: {
  matchId: string;
  moi: string;
  prenom: string;
  autreId: string;
  initial: Msg[];
  photo: string | null;
  depuis: string;
  premium: boolean;
  traduction?: boolean;
  /** Profil certifié (niveau 3) : sinon les cadeaux Prestige sont verrouillés dans le sélecteur. */
  certifie?: boolean;
  profilAutre?: Carte;
  commun?: { interets?: string[]; langues?: string[] };
}) {
  const t = useT();
  const presencesGlobal = usePresenceEnLigne();
  const erreur = (m: string) => t(Object.entries(ERREURS).find(([k]) => m.includes(k))?.[1] ?? 'e.notSent');
  const sb = useRef(supabaseBrowser()).current;
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [reacs, setReacs] = useState<Reac[]>([]);
  const cleConseil = `li-conseil-${matchId}`;
  const [conseil, setConseil] = useState(false);
  useEffect(() => { try { setConseil(localStorage.getItem(cleConseil) !== '1'); } catch { setConseil(true); } }, [cleConseil]);
  const [sorties, setSorties] = useState<Sortie[]>([]);
  const [feuilleSortie, setFeuilleSortie] = useState(false);
  const [feuilleJeu, setFeuilleJeu] = useState(false);
  const [jeuQ, setJeuQ] = useState<string>('q1');
  const [jeuRep, setJeuRep] = useState('');
  const [jeuInline, setJeuInline] = useState<Record<string, string>>({});
  const [ficheOuverte, setFicheOuverte] = useState(false);
  // Cadeaux offerts dans la conversation : identifiant du message → sticker (code + nom) résolu auprès de `cadeaux`.
  const [cadeauxMsg, setCadeauxMsg] = useState<Record<string, InfoCadeau>>({});
  const [feuilleCadeau, setFeuilleCadeau] = useState(false);
  const { pop: cadeauPop, jouerEnvoi } = useCadeauPop();
  const [cadeauEnvoi, setCadeauEnvoi] = useState(false);
  const [cadeauErr, setCadeauErr] = useState<string>();
  const [cadeauCode, setCadeauCode] = useState<string>();

  type Trad = { etat: 'charge' | 'ok' | 'meme' | 'erreur'; texte?: string; montre: boolean };
  const [trads, setTrads] = useState<Record<string, Trad>>({});
  async function traduire(id: string) {
    const cur = trads[id];
    if (cur && (cur.etat === 'ok' || cur.etat === 'meme')) { setTrads((x) => ({ ...x, [id]: { ...cur, montre: !cur.montre } })); return; }
    setTrads((x) => ({ ...x, [id]: { etat: 'charge', montre: true } }));
    try {
      const r = await fetch('/api/traduire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const j = await r.json();
      setTrads((x) => ({ ...x, [id]: j.ok ? { etat: j.identique ? 'meme' : 'ok', texte: j.texte, montre: true } : { etat: 'erreur', montre: true } }));
    } catch { setTrads((x) => ({ ...x, [id]: { etat: 'erreur', montre: true } })); }
  }
  const [aide, setAide] = useState<string | null>(null);
  const chargerSorties = useCallback(async () => {
    const dep = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data } = await sb.from('sorties').select('id,proposeur,type,lieu,quand,note,statut,bilan_proposeur,bilan_autre').eq('match_id', matchId).in('statut', ['propose', 'accepte']).gte('quand', dep).order('quand');
    setSorties((data ?? []) as Sortie[]);
  }, [sb, matchId]);
  useEffect(() => { void chargerSorties(); }, [chargerSorties, msgs.length]);
  async function actionSortie(f: () => PromiseLike<{ error: { message: string } | null }>) {
    setErr(undefined);
    const { error } = await f();
    if (error) { const k = Object.keys(ERR_SORTIE).find((x) => error.message.includes(x)); setErr(k ? t(ERR_SORTIE[k]) : erreur(error.message)); }
    void chargerSorties();
  }
  function prevenirProche(so: Sortie) {
    const txt = t('so.shareMsg', { name: prenom, date: t.date(so.quand), time: t.time(so.quand), lieu: so.lieu });
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
  }
  function fermerConseil() { setConseil(false); try { localStorage.setItem(cleConseil, '1'); } catch { /* stockage bloqué */ } }
  const [texte, setTexte] = useState('');
  const [err, setErr] = useState<string>();
  const [menu, setMenu] = useState(false);
  const [raison, setRaison] = useState('');
  const [fini, setFini] = useState<string>();
  const [actif, setActif] = useState<string | null>(null);
  const [reponse, setReponse] = useState<Msg | null>(null);
  const [edition, setEdition] = useState<Msg | null>(null);
  const [nudge, setNudge] = useState(false);
  const [emojis, setEmojis] = useState(false);
  const [enLigneCanal, setEnLigneCanal] = useState(false);
  const [ecrit, setEcrit] = useState(false);
  const [nouveaux, setNouveaux] = useState(0);
  const [copie, setCopie] = useState<string | null>(null);
  const [confirme, setConfirme] = useState(false);
  const fil = useRef<HTMLDivElement>(null);
  const bas = useRef<HTMLDivElement>(null);
  const procheBas = useRef(true);
  const canal = useRef<RealtimeChannel | null>(null);
  const frappe = useRef<{ dernier: number; arret?: ReturnType<typeof setTimeout> }>({ dernier: 0 });
  const zone = useRef<HTMLTextAreaElement>(null);
  const fichier = useRef<HTMLInputElement>(null);
  const attentes = useRef(new Map<string, { blob: Blob; type: 'audio' | 'image'; ms: number; ext: string; mime: string }>());
  const [rec, setRec] = useState<{ ms: number } | null>(null);
  const enreg = useRef<{ mr: MediaRecorder; flux: MediaStream; morceaux: Blob[]; debut: number; fmt: { mime: string; ext: string }; envoyer: boolean; tick: ReturnType<typeof setInterval> } | null>(null);

  const presenceAutorisee = profilAutre?.presence_visible !== false;
  const enLigne = presenceAutorisee && (enLigneCanal || presencesGlobal.has(autreId));

  const chargerReacs = useCallback(async (ids: string[]) => {
    if (!ids.length) return;
    const { data } = await sb.from('message_reactions').select('message_id,user_id,emoji').in('message_id', ids);
    if (data) setReacs(data as Reac[]);
  }, [sb]);

  /** Relie chaque message-cadeau au sticker du catalogue (deux lectures simples : RLS `cadeaux` = participants). */
  const resoudreCadeaux = useCallback(async (liste: Msg[]) => {
    const ids = [...new Set(liste.map((m) => m.cadeau_id).filter((x): x is string => Boolean(x)))];
    if (!ids.length) return;
    const { data: envoyes } = await sb.from('cadeaux').select('id,cadeau_id').in('id', ids);
    const catIds = [...new Set(((envoyes ?? []) as { id: string; cadeau_id: string }[]).map((c) => c.cadeau_id))];
    const { data: cats } = catIds.length ? await sb.from('cadeaux_catalogue').select('id,code,nom').in('id', catIds) : { data: [] };
    const catalogue = new Map<string, InfoCadeau>(((cats ?? []) as { id: string; code: string; nom: string }[]).map((c) => [c.id, { code: c.code, nom: c.nom }]));
    const parCadeau = new Map<string, InfoCadeau>();
    for (const c of (envoyes ?? []) as { id: string; cadeau_id: string }[]) { const i = catalogue.get(c.cadeau_id); if (i) parCadeau.set(c.id, i); }
    setCadeauxMsg((d) => { const n = { ...d }; for (const m of liste) { const i = m.cadeau_id ? parCadeau.get(m.cadeau_id) : undefined; if (i) n[m.id] = i; } return n; });
  }, [sb]);

  const charger = useCallback(async () => {
    const { data } = await sb.from('messages').select(COLS).eq('match_id', matchId).order('created_at', { ascending: true }).limit(200);
    if (data) {
      setMsgs((l) => [...(data as Msg[]), ...l.filter((x) => x.etat && !(data as Msg[]).some((d) => d.id === x.id))]);
      void chargerReacs((data as Msg[]).map((m) => m.id));
      void resoudreCadeaux(data as Msg[]);
    }
    await sb.rpc('marquer_lus', { p_match: matchId });
    prevenirChangement(); // la pastille « Messages » de la barre du bas se met à jour tout de suite
  }, [sb, matchId, chargerReacs, resoudreCadeaux]);

  useEffect(() => {
    charger();
    let annule = false;
    let ch: ReturnType<typeof sb.channel> | null = null;
    (async () => {
      const nom = `chat-${matchId}`;
      const existants = sb.getChannels().filter((x) => x.topic === `realtime:${nom}`);
      if (existants.length) await Promise.all(existants.map((x) => sb.removeChannel(x)));
      if (annule) return;
      const canalActif = sb.channel(nom, { config: { presence: { key: moi } } })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `match_id=eq.${matchId}` }, (p) => {
          const m = p.new as Msg;
          setMsgs((l) => (l.some((x) => x.id === m.id) ? l : [...l, m]));
          if (m.cadeau_id) void resoudreCadeaux([m]);
          if (m.sender_id !== moi) {
            void sb.rpc('marquer_lus', { p_match: matchId }).then(() => undefined);
            if (!procheBas.current) setNouveaux((n) => n + 1);
          }
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `match_id=eq.${matchId}` }, (p) => {
          const m = p.new as Msg;
          setMsgs((l) => l.map((x) => (x.id === m.id ? { ...x, read_at: m.read_at, deleted_at: m.deleted_at, body: m.body, edited_at: m.edited_at } : x)));
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, () => { void charger(); })
        .on('presence', { event: 'sync' }, () => {
          const autres = (canalActif.presenceState() as Record<string, { typing?: boolean }[]>)[autreId] ?? [];
          setEnLigneCanal(autres.length > 0);
          setEcrit(autres.some((x) => x.typing));
        })
        .subscribe((statut) => { if (statut === 'SUBSCRIBED') void canalActif.track({ typing: false }); });
      ch = canalActif;
      canal.current = canalActif;
    })();
    const filet = setInterval(() => { if (document.visibilityState === 'visible') charger(); }, 30000);
    const retour = () => { if (document.visibilityState === 'visible') charger(); };
    document.addEventListener('visibilitychange', retour);
    return () => { annule = true; clearInterval(filet); document.removeEventListener('visibilitychange', retour); canal.current = null; if (ch) void sb.removeChannel(ch); };
  }, [charger, sb, matchId, moi, autreId, resoudreCadeaux]);

  const defiler = useCallback((doux = true) => { bas.current?.scrollIntoView({ block: 'end', behavior: doux ? 'smooth' : 'auto' }); setNouveaux(0); }, []);
  useEffect(() => { if (procheBas.current) defiler(false); }, [msgs.length, ecrit, defiler]);
  useEffect(() => {
    if (!actif && !menu) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setActif(null); setMenu(false); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [actif, menu]);

  function surDefilement() {
    const el = fil.current; if (!el) return;
    procheBas.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
    if (procheBas.current) setNouveaux(0);
  }

  function signalerFrappe(valeur: string) {
    setTexte(valeur);
    const ch = canal.current; if (!ch) return;
    const f = frappe.current;
    const maintenant = Date.now();
    if (valeur && maintenant - f.dernier > 2000) { f.dernier = maintenant; void ch.track({ typing: true }); }
    clearTimeout(f.arret);
    f.arret = setTimeout(() => { f.dernier = 0; void ch.track({ typing: false }); }, 2500);
    const el = zone.current; if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 120)}px`; }
  }

  const offrirEnCours = useRef(false);
  // Catalogue et solde préchargés dès l'ouverture de la conversation : la feuille cadeau s'ouvre pleine.
  useEffect(() => { void chargerCatalogue().then(() => undefined, () => undefined); }, []);
  /**
   * Offrir un cadeau dans la conversation, instantanément : la feuille se referme et la bulle-cadeau apparaît tout de suite
   * (« en envoi ») ; `envoyer_cadeau` débite et écrit le message-cadeau en une seule transaction, puis la bulle réelle
   * remplace la bulle provisoire (dédoublonnée par id). Si la base refuse, rien n'a été débité : la bulle disparaît
   * et la feuille se rouvre avec l'explication (recharge proposée si le solde manque).
   */
  async function offrirCadeau(cadeau: string, message: string) {
    if (cadeauEnvoi || offrirEnCours.current) return;
    offrirEnCours.current = true;
    setCadeauErr(undefined); setCadeauCode(undefined);
    setFeuilleCadeau(false);
    const tmp = `tmp-${Date.now()}`;
    const info = catalogueEnMemoire()?.find((c) => c.id === cadeau);
    setMsgs((l) => [...l, { id: tmp, sender_id: moi, body: message || '', created_at: new Date().toISOString(), read_at: null, cadeau_id: cadeau, etat: 'envoi' }]);
    if (info) setCadeauxMsg((d) => ({ ...d, [tmp]: { code: info.code, nom: info.nom } }));
    procheBas.current = true;
    setCadeauEnvoi(true);
    const { data, error } = await sb.rpc('envoyer_cadeau', { p_cadeau: cadeau, p_pour: autreId, p_cible_type: 'match', p_cible_id: matchId, p_message: message || null });
    setCadeauEnvoi(false);
    offrirEnCours.current = false;
    const retirer = () => { setMsgs((l) => l.filter((x) => x.id !== tmp)); setCadeauxMsg((d) => { const n = { ...d }; delete n[tmp]; return n; }); };
    if (error) {
      // La base lève des erreurs nommées (SQLSTATE P0001) : le code est dans `message`.
      const code = error.message ?? '';
      const traduit: Record<string, string> = {
        solde_insuffisant: t('fil.giftNoBalance'),
        limite_cadeaux: t('fil.giftLimit'),
        plafond_atteint: t('fil.giftLimit'),
        contact_interdit: t('e.contact'),
        bloque: t('e.gone'),
        destinataire_indisponible: t('e.gone'),
        compte_inactif: t('e.inactive'),
        verification_requise: t('e.verif'),
        certification_requise: t('fil.giftVerif'),
      };
      retirer();
      setCadeauErr(traduit[code] ?? t('fil.giftErr')); setCadeauCode(code);
      setFeuilleCadeau(true);
      return;
    }
    const r = data as { id?: string; message_id?: string | null; solde_xof?: number };
    if (typeof r?.solde_xof === 'number') fixerSolde(r.solde_xof);
    // Push + cloche au destinataire (une alerte par cadeau, jamais le mot d'accompagnement) ; silencieux en cas d'échec.
    if (r?.id) void fetch('/api/notif/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matchId, kind: 'cadeau', cadeauId: r.id }) }).catch(() => undefined);
    // La bulle réelle remplace la provisoire ; elle arrive aussi par Realtime (dédoublonnée par id).
    const { data: ligne } = r?.message_id ? await sb.from('messages').select(COLS).eq('id', r.message_id).maybeSingle() : { data: null };
    if (!ligne) { retirer(); return; }
    // Dès 5 000 FCFA (palier « grand » et plus), le grand effet d'envoi du Fil joue par-dessus la conversation ;
    // en dessous, la bulle-cadeau anime d'elle-même le sticker à l'arrivée.
    const palier = info ? palierCadeau(info.prix_xof) : null;
    if (info && (palier === 'grand' || palier === 'xl' || palier === 'prestige')) jouerEnvoi(info);
    const m = ligne as Msg;
    setMsgs((l) => { const sans = l.filter((x) => x.id !== tmp); return sans.some((x) => x.id === m.id) ? sans : [...sans, m]; });
    setCadeauxMsg((d) => { const n = { ...d }; delete n[tmp]; return n; });
    void resoudreCadeaux([m]);
  }

  async function poster(body: string, cite: string | null, tmp: string) {
    const att = attentes.current.get(tmp);
    let media: { media_path: string; media_type: string; media_ms: number } | undefined;
    if (att) {
      const chemin = `${matchId}/${moi}/${crypto.randomUUID()}.${att.ext}`;
      const { error: ep } = await sb.storage.from('chat').upload(chemin, att.blob, { contentType: att.mime.split(';')[0] });
      if (ep) { setMsgs((l) => l.map((x) => (x.id === tmp ? { ...x, etat: 'echec' } : x))); setErr(t('e.notSent')); return; }
      media = { media_path: chemin, media_type: att.type, media_ms: att.ms };
    }
    const { data, error } = await sb.from('messages').insert({ match_id: matchId, sender_id: moi, body, reply_to: cite, ...media }).select(COLS).single();
    if (error || !data) {
      setMsgs((l) => l.map((x) => (x.id === tmp ? { ...x, etat: 'echec' } : x)));
      setErr(erreur(error?.message ?? ''));
      if (media) void sb.storage.from('chat').remove([media.media_path]);
      return;
    }
    attentes.current.delete(tmp);
    void fetch('/api/notif/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matchId, kind: 'message' }) }).catch(() => undefined);
    setMsgs((l) => {
      const reel = data as Msg;
      const sans = l.filter((x) => x.id !== tmp);
      return sans.some((x) => x.id === reel.id) ? sans : [...sans, reel];
    });
  }

  function envoyerMedia(blob: Blob, type: 'audio' | 'image', ms: number, ext: string, mime: string) {
    setErr(undefined);
    const tmp = `tmp-${Date.now()}`;
    const cite = reponse?.id ?? null;
    const body = t(type === 'audio' ? 'chat.voiceBody' : 'chat.photoBody');
    attentes.current.set(tmp, { blob, type, ms, ext, mime });
    setMsgs((l) => [...l, { id: tmp, sender_id: moi, body, created_at: new Date().toISOString(), read_at: null, reply_to: cite, etat: 'envoi' }]);
    setReponse(null);
    procheBas.current = true;
    void poster(body, cite, tmp);
  }

  async function choisirPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f || !f.type.startsWith('image/')) return;
    try { envoyerMedia(await reduirePhoto(f), 'image', 1, 'jpg', 'image/jpeg'); } catch { setErr(t('e.notSent')); }
  }

  async function demarrerVocal() {
    const fmt = formatAudio();
    if (!fmt || !navigator.mediaDevices?.getUserMedia) return setErr(t('chat.micDenied'));
    let flux: MediaStream;
    try { flux = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return setErr(t('chat.micDenied')); }
    setErr(undefined);
    const mr = new MediaRecorder(flux, { mimeType: fmt.mime });
    const morceaux: Blob[] = [];
    mr.ondataavailable = (ev) => { if (ev.data.size) morceaux.push(ev.data); };
    const debut = Date.now();
    const tick = setInterval(() => {
      const ms = Date.now() - debut;
      setRec({ ms });
      if (ms >= 60000) arreterVocal(true);
    }, 250);
    mr.onstop = () => {
      flux.getTracks().forEach((x) => x.stop());
      clearInterval(tick);
      const e = enreg.current; enreg.current = null; setRec(null);
      if (e?.envoyer && morceaux.length) {
        const ms = Math.min(60000, Date.now() - debut);
        if (ms >= 800) envoyerMedia(new Blob(morceaux, { type: fmt.mime }), 'audio', ms, fmt.ext, fmt.mime);
      }
    };
    enreg.current = { mr, flux, morceaux, debut, fmt, envoyer: false, tick };
    setRec({ ms: 0 });
    mr.start();
  }
  function arreterVocal(envoyer: boolean) {
    const e = enreg.current; if (!e) return;
    e.envoyer = envoyer;
    if (e.mr.state !== 'inactive') e.mr.stop();
  }
  useEffect(() => () => { const e = enreg.current; if (e) { e.envoyer = false; clearInterval(e.tick); if (e.mr.state !== 'inactive') e.mr.stop(); } }, []);

  function envoyer(e?: React.FormEvent) {
    e?.preventDefault();
    const body = texte.trim();
    if (!body) return;
    setErr(undefined);
    if (edition) { void modifier(edition, body); return; }
    const tmp = `tmp-${Date.now()}`;
    const cite = reponse?.id ?? null;
    setMsgs((l) => [...l, { id: tmp, sender_id: moi, body, created_at: new Date().toISOString(), read_at: null, reply_to: cite, etat: 'envoi' }]);
    setTexte(''); setReponse(null); setEmojis(false);
    if (zone.current) zone.current.style.height = 'auto';
    clearTimeout(frappe.current.arret); frappe.current.dernier = 0; void canal.current?.track({ typing: false });
    procheBas.current = true;
    void poster(body, cite, tmp);
  }
  function reessayer(m: Msg) {
    setErr(undefined);
    setMsgs((l) => l.map((x) => (x.id === m.id ? { ...x, etat: 'envoi' } : x)));
    void poster(m.body, m.reply_to ?? null, m.id);
  }

  async function reagir(m: Msg, emoji: string) {
    setActif(null);
    setReacs((l) => {
      const mienne = l.find((r) => r.message_id === m.id && r.user_id === moi);
      const sans = l.filter((r) => !(r.message_id === m.id && r.user_id === moi));
      return mienne?.emoji === emoji ? sans : [...sans, { message_id: m.id, user_id: moi, emoji }];
    });
    const { error } = await sb.rpc('reagir', { p_message: m.id, p_emoji: emoji });
    if (error) void charger();
  }
  function reserve() { setActif(null); setNudge(true); }
  function commencerEdition(m: Msg) {
    setActif(null); setReponse(null); setErr(undefined); setNudge(false); setEdition(m); setTexte(m.body);
    setTimeout(() => zone.current?.focus(), 0);
  }
  function annulerEdition() { setEdition(null); setTexte(''); if (zone.current) zone.current.style.height = 'auto'; }
  async function modifier(m: Msg, body: string) {
    if (body === m.body) return annulerEdition();
    const ancien = m.body;
    setMsgs((l) => l.map((x) => (x.id === m.id ? { ...x, body, edited_at: new Date().toISOString() } : x)));
    annulerEdition();
    const { error } = await sb.rpc('modifier_message', { p_message: m.id, p_body: body });
    if (error) {
      setMsgs((l) => l.map((x) => (x.id === m.id ? { ...x, body: ancien, edited_at: m.edited_at } : x)));
      if (error.message.includes('premium_requis')) setNudge(true); else setErr(erreur(error.message));
    }
  }
  async function supprimer(m: Msg) {
    setActif(null);
    setMsgs((l) => l.map((x) => (x.id === m.id ? { ...x, deleted_at: new Date().toISOString() } : x)));
    const { error } = await sb.rpc('supprimer_message', { p_message: m.id });
    if (error) void charger();
  }
  async function copier(m: Msg) {
    try { await navigator.clipboard.writeText(m.body); setCopie(m.id); setTimeout(() => setCopie(null), 1400); } catch { /* presse-papiers indisponible */ }
    setActif(null);
  }
  function repondre(m: Msg) { setReponse(m); setActif(null); zone.current?.focus(); }

  async function bloquer() {
    setMenu(false);
    const { error } = await sb.rpc('bloquer', { p_user: autreId });
    setFini(error ? undefined : t('chat.blocked', { name: prenom }));
    if (error) setErr(t('c.actionErr'));
  }
  async function defaire() {
    setMenu(false);
    const { error } = await sb.rpc('defaire_match', { p_match: matchId });
    if (error) return setErr(t('c.actionErr'));
    setFini(t('chat.unmatched', { name: prenom }));
  }
  async function signaler() {
    if (!raison) return;
    setMenu(false);
    const { error } = await sb.rpc('signaler', { p_user: autreId, p_reason: raison });
    if (error) return setErr(error.message.includes('trop_de') ? t('c.reportLimit') : t('c.actionErr'));
    setFini(t('chat.reported', { name: prenom }));
  }

  if (fini) {
    return (
      <div className="vide" style={{ flex: 1, justifyContent: 'center' }}>
        <p role="status">{fini}</p>
        <Link className="cta" style={{ maxWidth: 300 }} href="/matchs">{t('chat.back')}</Link>
      </div>
    );
  }

  const idees = [t('chat.i1', { name: prenom }), t('chat.i2'), t('chat.i3')];
  const cle = (iso: string) => new Date(iso).toDateString();
  const jour = (iso: string) => {
    const d = new Date(iso); const auj = new Date();
    if (d.toDateString() === auj.toDateString()) return t('chat.today');
    if (d.toDateString() === new Date(auj.getTime() - 86400000).toDateString()) return t('chat.yesterday');
    return t.date(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const parId = new Map(msgs.map((m) => [m.id, m]));
  const mesReponsesJeu = new Set(
    msgs
      .filter((m) => m.sender_id === moi && !m.deleted_at)
      .map((m) => parseJeuMsg(m.body))
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.kind === 'REP'))
      .map((p) => p.qKey),
  );
  async function envoyerJeu(kind: 'JEU' | 'REP', qKey: string, ans: string) {
    const clean = ans.trim().replace(/\|/g, ' ');
    if (!clean) return;
    const body = `🎲${kind}|${qKey}|${clean}`;
    const { data, error } = await sb.from('messages').insert({ match_id: matchId, sender_id: moi, body }).select(COLS).single();
    if (error) { setErr(erreur(error.message)); return; }
    if (data) setMsgs((x) => [...x, data as Msg]);
  }
  const nomDe = (m: Msg) => (m.sender_id === moi ? t('chat.me') : prenom);
  const pasMobile = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;

  return (
    <>
      <header className="chat-top">
        <Link className="mb-ico" href="/matchs" aria-label={t('chat.back')}><ChevronLeft /></Link>

        {profilAutre ? (
          <button
            type="button"
            className="chat-profil-btn"
            onClick={() => setFicheOuverte(true)}
            aria-label={t('chat.viewProfileFull', { name: prenom })}
          >
            <div className="chat-av">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" />
              ) : (
                <span className="av-init">{prenom.charAt(0).toUpperCase()}</span>
              )}
              {enLigne && <i className="chat-on" aria-hidden="true" />}
            </div>
            <div className="chat-profil-txt">
              <b className="chat-nom">
                <span>{prenom}</span>
                {profilAutre.verification_level >= 2 && (
                  <ShieldIcon size={14} />
                )}
                {profilAutre.verification_level >= 3 && <em className="chat-certif">{t('badge.verif3')}</em>}
              </b>
              <span className={`small${enLigne || ecrit ? ' chat-etat' : ''}`}>
                {ecrit ? t('chat.typing', { name: prenom }) : enLigne ? t('chat.online') : t('chat.matchOn', { date: depuis })}
              </span>
            </div>
            <span className="chat-voir-pill">
              {t('chat.viewProfile')} <ChevronRight size={14} />
            </span>
          </button>
        ) : (
          <div className="chat-profil-statique">
            <div className="chat-av">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" />
              ) : (
                <span className="av-init">{prenom.charAt(0).toUpperCase()}</span>
              )}
              {enLigne && <i className="chat-on" aria-hidden="true" />}
            </div>
            <div className="chat-profil-txt">
              <b className="chat-nom">{prenom}</b>
              <span className={`small${enLigne || ecrit ? ' chat-etat' : ''}`}>
                {ecrit ? t('chat.typing', { name: prenom }) : enLigne ? t('chat.online') : t('chat.matchOn', { date: depuis })}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          className="mb-ico"
          aria-haspopup="dialog"
          aria-label={t('chat.gift')}
          title={t('chat.gift')}
          onClick={() => { setCadeauErr(undefined); setFeuilleCadeau(true); }}
        >
          <GiftIcon size={20} />
        </button>
        <button
          type="button"
          className="mb-ico"
          aria-expanded={menu}
          aria-label={t('chat.options')}
          onClick={() => { setConfirme(false); setMenu((v) => !v); }}
        >
          <FlagIcon size={18} />
        </button>
      </header>

      {profilAutre && profilAutre.verification_level < 3 && (
        <div className="chat-alerte-id" role="note">
          <ShieldIcon size={16} />
          <span>{t('chat.noId', { name: prenom })}</span>
        </div>
      )}

      {sorties.length > 0 && (
        <div className="so-liste">
          {sorties.map((so) => {
            const mienne = so.proposeur === moi;
            const passee = new Date(so.quand).getTime() < Date.now();
            const monBilan = mienne ? so.bilan_proposeur : so.bilan_autre;
            return (
              <section key={so.id} className={`so-carte${so.statut === 'accepte' ? ' ok' : ''}`}>
                <div className="so-tete"><CalendarIcon size={16} />{so.statut === 'accepte' ? t(passee ? 'so.ended' : 'so.accepted') : mienne ? t('so.pendingMe', { name: prenom }) : t('so.pendingThem', { name: prenom })}</div>
                <b>{t(`so.type.${so.type}`)} · {so.lieu}</b>
                <p>{t.date(so.quand, { weekday: 'long', day: 'numeric', month: 'long' })} · {t.time(so.quand)}</p>
                {so.note && <p>{so.note}</p>}
                <div className="so-act">
                  {so.statut === 'propose' && !mienne && <><button type="button" className="plein" onClick={() => actionSortie(() => sb.rpc('repondre_sortie', { p_id: so.id, p_accepter: true }))}>{t('so.accept')}</button><button type="button" onClick={() => actionSortie(() => sb.rpc('repondre_sortie', { p_id: so.id, p_accepter: false }))}>{t('so.decline')}</button></>}
                  {so.statut === 'accepte' && !passee && <button type="button" className="plein" onClick={() => prevenirProche(so)}>{t('so.share')}</button>}
                  {!(passee && so.statut === 'accepte') && (so.statut === 'accepte' || mienne) && <button type="button" className="danger" onClick={() => actionSortie(() => sb.rpc('annuler_sortie', { p_id: so.id }))}>{t('so.cancel')}</button>}
                </div>
                {so.statut === 'accepte' && passee && !monBilan && (
                  <div className="col" style={{ gap: 6 }}>
                    <p><b style={{ fontSize: 15 }}>{t('so.checkT')}</b></p>
                    <div className="so-act">
                      <button type="button" className="plein" onClick={() => actionSortie(() => sb.rpc('bilan_sortie', { p_id: so.id, p_etat: 'ok' }))}>{t('so.checkOk')}</button>
                      <button type="button" className="danger" onClick={() => { setAide(so.id); void actionSortie(() => sb.rpc('bilan_sortie', { p_id: so.id, p_etat: 'aide' })); }}>{t('so.checkHelp')}</button>
                    </div>
                  </div>
                )}
                {monBilan === 'ok' && <p>{t('so.okThanks')}</p>}
                {(monBilan === 'aide' || aide === so.id) && <div className="so-aide"><b>{t('so.helpT')}</b><p>{t('so.helpP')}</p></div>}
              </section>
            );
          })}
        </div>
      )}

      {conseil && (
        <aside className="ch-tip" role="note">
          <ShieldIcon size={20} />
          <div>
            <b>{t('ch.tipT')}</b>
            <p>{t('ch.tipP')}</p>
            <div className="ch-tip-act"><Link href="/securite">{t('ch.tipMore')}</Link><button type="button" onClick={fermerConseil}>{t('ch.tipOk')}</button></div>
          </div>
        </aside>
      )}

      <div className="fil-wrap">
        <div className="fil2" ref={fil} onScroll={surDefilement} onClick={() => setActif(null)} role="log" aria-live="polite" aria-label={t('chat.convWith', { name: prenom })}>
          {msgs.length === 0 && (
            <div className="chat-vide-match">
              <div className="chat-vide-av">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="" />
                ) : (
                  <span className="av-init">{prenom.charAt(0).toUpperCase()}</span>
                )}
                <span className="chat-vide-coeur" aria-hidden="true"><HeartIcon size={15} /></span>
              </div>
              <h2>{t('chat.emptyT')}</h2>
              <p>{t('chat.emptyP', { name: prenom })}</p>
              <small className="chat-ice-label">{t('chat.iceHint')}</small>
              <div className="chat-idees">
                {idees.map((x) => (
                  <button key={x} type="button" className="pastille chat-idee" onClick={() => { signalerFrappe(x); zone.current?.focus(); }}>
                    <span>« {x} »</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {msgs.map((m, n) => {
            const nouveauJour = n === 0 || cle(m.created_at) !== cle(msgs[n - 1].created_at);
            const mien = m.sender_id === moi;
            const supprime = Boolean(m.deleted_at);
            const cite = m.reply_to ? parId.get(m.reply_to) : undefined;
            const rs = reacs.filter((r) => r.message_id === m.id);
            const groupes = REACTIONS.map((e) => ({ e, n: rs.filter((r) => r.emoji === e).length, moi: rs.some((r) => r.emoji === e && r.user_id === moi) })).filter((g) => g.n > 0);
            const ouvert = actif === m.id && !supprime && !m.etat;
            return (
              <div key={m.id} className={`msg-ligne ${mien ? 'moi' : 'autre'}`} id={`m-${m.id}`}>
                {nouveauJour && <div className="jour">{jour(m.created_at)}</div>}
                <div
                  className={`bulle2 ${mien ? 'moi' : 'autre'}${m.cadeau_id && !supprime ? ' cadeau' : ''}${supprime ? ' supprime' : ''}${m.etat === 'echec' ? ' echec' : ''}${m.etat === 'envoi' ? ' envoi' : ''}`}
                  onClick={(e) => { e.stopPropagation(); if (!supprime && !m.etat) setActif(ouvert ? null : m.id); }}
                  role={supprime ? undefined : 'button'} tabIndex={supprime || m.etat ? undefined : 0}
                  onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !supprime && !m.etat) { e.preventDefault(); setActif(ouvert ? null : m.id); } }}
                >
                  {supprime ? <em>{t('chat.deleted')}</em> : (
                    <>
                      {cite && (
                        <button type="button" className="citation" onClick={(e) => { e.stopPropagation(); document.getElementById(`m-${cite.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}>
                          <b>{nomDe(cite)}</b><span>{cite.deleted_at ? t('chat.deleted') : cite.body}</span>
                        </button>
                      )}
                      {m.cadeau_id ? (
                        (() => {
                          const info = cadeauxMsg[m.id];
                          const img = info ? imageCadeau(info.code, 192) : undefined;
                          return (
                            <span className="chat-cadeau" data-cadeau={info?.code}>
                              {img ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img className="chat-cadeau-img" src={img} alt={info?.nom ?? ''} />
                              ) : (
                                <span className="chat-cadeau-emoji" aria-hidden="true">{iconeCadeau(info?.code)}</span>
                              )}
                              {info && <b className="chat-cadeau-nom">{info.nom}</b>}
                              {m.body && m.body !== '🎁' && <span className="chat-cadeau-mot">{m.body}</span>}
                            </span>
                          );
                        })()
                        ) : m.media_type === 'audio' && m.media_path ? <Vocal path={m.media_path} ms={m.media_ms ?? 1000} />
                        : m.media_type === 'image' && m.media_path ? <PhotoChat path={m.media_path} />
                        : (() => {
                            const jeu = parseJeuMsg(m.body);
                            if (jeu) {
                              const qLabel = JEUX_KEYS[jeu.qKey] ? t(JEUX_KEYS[jeu.qKey]) : jeu.qKey;
                              const floute = jeu.kind === 'JEU' && !mien && !mesReponsesJeu.has(jeu.qKey);
                              return (
                                <div className="chat-jeu" onClick={(e) => e.stopPropagation()}>
                                  <span className="chat-jeu-tag">🎲 {t('chat.gameTitle')}</span>
                                  <strong className="chat-jeu-q">{qLabel}</strong>
                                  <p className={`chat-jeu-a${floute ? ' flou' : ''}`}>{jeu.ans}</p>
                                  {floute && (
                                    <form className="chat-jeu-form" onSubmit={(e) => {
                                      e.preventDefault();
                                      const val = jeuInline[m.id] ?? '';
                                      if (!val.trim()) return;
                                      void envoyerJeu('REP', jeu.qKey, val);
                                      setJeuInline((x) => ({ ...x, [m.id]: '' }));
                                    }}>
                                      <input
                                        type="text"
                                        className="zone"
                                        value={jeuInline[m.id] ?? ''}
                                        onChange={(e) => setJeuInline((x) => ({ ...x, [m.id]: e.target.value.slice(0, 140) }))}
                                        placeholder={t('chat.gameAnswerPh')}
                                      />
                                      <button type="submit" className="cta" style={{ height: 36, fontSize: 13 }} disabled={!(jeuInline[m.id] ?? '').trim()}>
                                        {t('chat.gameReveal')}
                                      </button>
                                    </form>
                                  )}
                                </div>
                              );
                            }
                            return AUTO[m.body] ? t(AUTO[m.body]) : m.body;
                          })()}
                      {traduction && !mien && !m.media_path && !m.cadeau_id && !m.etat && !AUTO[m.body] && (() => {
                        const tr = trads[m.id];
                        return (
                          <span className="trad" onClick={(e) => e.stopPropagation()}>
                            {tr?.montre && tr.etat === 'ok' && <span className="trad-texte" lang={t.lang}>{tr.texte}</span>}
                            {tr?.montre && tr.etat === 'meme' && <span className="trad-info">{t('tr.same')}</span>}
                            {tr?.montre && tr.etat === 'erreur' && <span className="trad-info" role="alert">{t('tr.err')}</span>}
                            <button type="button" onClick={() => void traduire(m.id)} disabled={tr?.etat === 'charge'}>{tr?.etat === 'charge' ? t('tr.loading') : tr?.montre && (tr.etat === 'ok' || tr.etat === 'meme') ? t('tr.hide') : t('tr.btn')}</button>
                          </span>
                        );
                      })()}
                    </>
                  )}
                  <span className="heure">
                    {m.edited_at && !supprime ? `${t('chat.edited')} · ` : ''}
                    {t.time(m.created_at)}
                    {m.etat === 'envoi' ? ` · ${t('chat.sending')}` : mien && m.read_at && !supprime ? <span className="lu-coche">{t('chat.read')}</span> : ''}
                  </span>
                </div>
                {!supprime && groupes.length > 0 && (
                  <div className="reacs">
                    {groupes.map((g) => <button key={g.e} type="button" className={g.moi ? 'on' : ''} onClick={() => reagir(m, g.e)} aria-label={`${g.e} ${g.n}`}>{g.e}{g.n > 1 && <small>{g.n}</small>}</button>)}
                  </div>
                )}
                {m.etat === 'echec' && <button type="button" className="reessai" onClick={() => reessayer(m)}>{t('chat.failed')}</button>}
                {ouvert && (
                  <div className="actions-msg" role="menu" onClick={(e) => e.stopPropagation()}>
                    <div className="react-barre" role="group" aria-label={t('chat.react')}>
                      {REACTIONS.map((e) => <button key={e} type="button" onClick={() => reagir(m, e)} aria-label={e}>{e}</button>)}
                    </div>
                    <div className="act-liste">
                      <button type="button" onClick={() => repondre(m)}>{t('chat.reply')}</button>
                      {!m.media_type && !m.cadeau_id && <button type="button" onClick={() => copier(m)}>{t('chat.copy')}</button>}
                      {mien && !m.media_type && !m.cadeau_id && <button type="button" onClick={() => (premium ? commencerEdition(m) : reserve())}>{t('chat.edit')}{!premium && <small className="tag-prem">Premium</small>}</button>}
                      {mien && <button type="button" className="danger" onClick={() => (premium ? supprimer(m) : reserve())}>{t('chat.del')}{!premium && <small className="tag-prem">Premium</small>}</button>}
                    </div>
                  </div>
                )}
                {copie === m.id && <span className="petit-toast" role="status">{t('chat.copied')}</span>}
              </div>
            );
          })}
          {ecrit && <div className="bulle2 autre ecrit" aria-hidden="true"><i /><i /><i /></div>}
          <div ref={bas} />
        </div>
        {nouveaux > 0 && <button type="button" className="vers-bas" onClick={() => defiler()}>{t('chat.newMsgs')} · {nouveaux}</button>}
      </div>

      {err && <div className="erreur" role="alert">{err}</div>}
      {nudge && (
        <div className="erreur" role="alert">
          {t('chat.premiumOnly')} <Link href="/abonnement?plan=premium#choix" style={{ fontWeight: 800, textDecoration: 'underline' }}>{t('chat.seePremium')}</Link>
        </div>
      )}
      {edition && (
        <div className="reponse-barre">
          <div><b>{t('chat.editing')}</b><span>{edition.body}</span></div>
          <button type="button" onClick={annulerEdition} aria-label={t('chat.cancelEdit')}><XIcon size={18} /></button>
        </div>
      )}
      {reponse && (
        <div className="reponse-barre">
          <div><b>{t('chat.replyTo', { name: nomDe(reponse) })}</b><span>{reponse.body}</span></div>
          <button type="button" onClick={() => setReponse(null)} aria-label={t('chat.cancelReply')}><XIcon size={18} /></button>
        </div>
      )}
      {emojis && <div className="emoji-panneau" role="group" aria-label={t('chat.emoji')}>{EMOJIS.map((e) => <button key={e} type="button" onClick={() => { signalerFrappe(texte + e); zone.current?.focus(); }}>{e}</button>)}</div>}
      {rec ? (
        <div className="compo rec" role="group" aria-label={t('chat.recording')}>
          <button type="button" className="compo-emoji" onClick={() => arreterVocal(false)} aria-label={t('chat.recCancel')}><XIcon size={20} /></button>
          <span className="rec-point" aria-hidden="true" />
          <span className="rec-t" role="timer">{Math.floor(rec.ms / 60000)}:{String(Math.floor(rec.ms / 1000) % 60).padStart(2, '0')}</span>
          <span className="rec-l">{t('chat.recording')}</span>
          <button type="button" className="rond envoyer" onClick={() => arreterVocal(true)} aria-label={t('chat.recStop')}><SendIcon size={20} /></button>
        </div>
      ) : (
        <form className="compo" onSubmit={envoyer}>
          <button type="button" className="compo-emoji" aria-pressed={emojis} aria-label={t('chat.emoji')} onClick={() => setEmojis((v) => !v)}>😊</button>
          <label className="sr" htmlFor="msg">{t('chat.you')}</label>
          <textarea
            id="msg" ref={zone} rows={1} value={texte} maxLength={1000} placeholder={t('chat.ph', { name: prenom })} autoComplete="off"
            onChange={(e) => signalerFrappe(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && pasMobile) { e.preventDefault(); envoyer(); } }}
          />
          {texte.length > 850 && <span className="compo-nb" aria-hidden="true">{texte.length}/1000</span>}
          {texte.trim() ? (
            <button className="rond envoyer" aria-label={t('chat.send')}><SendIcon size={20} /></button>
          ) : (
            <>
              <input ref={fichier} type="file" accept="image/*" hidden onChange={choisirPhoto} />
              <button type="button" className="compo-emoji" onClick={() => setFeuilleJeu(true)} aria-label={t('chat.gameBtn')}>🎲</button>
              <button type="button" className="compo-emoji" onClick={() => setFeuilleSortie(true)} aria-label={t('so.btn')}><CalendarIcon size={22} /></button>
              <button type="button" className="compo-emoji" onClick={() => fichier.current?.click()} aria-label={t('chat.addPhoto')}><ImageIcon size={22} /></button>
              <button type="button" className="rond envoyer micro" onClick={demarrerVocal} aria-label={t('chat.rec')}><MicIcon size={22} /></button>
            </>
          )}
        </form>
      )}

      {cadeauPop && <CadeauPop pop={cadeauPop} />}
      {feuilleCadeau && (
        <FeuilleCadeau
          prenom={prenom}
          contexte="chat"
          verifie={certifie}
          envoi={cadeauEnvoi}
          erreur={cadeauErr}
          sansBalance={cadeauCode === 'solde_insuffisant'}
          onClose={() => { setFeuilleCadeau(false); setCadeauErr(undefined); }}
          onEnvoyer={offrirCadeau}
        />
      )}
      {feuilleJeu && (
        <div className="voile" role="dialog" aria-modal="true" aria-label={t('chat.gameTitle')} onClick={(e) => { if (e.target === e.currentTarget) setFeuilleJeu(false); }}>
          <div className="feuille chat-menu-feuille">
            <div className="poignee" />
            <div className="chat-menu-tete">
              <h2>🎲 {t('chat.gameTitle')}</h2>
              <button type="button" className="flt-x" onClick={() => setFeuilleJeu(false)} aria-label={t('fiche.close')}><XIcon size={18} /></button>
            </div>
            <p className="small">{t('chat.gameSub', { name: prenom })}</p>
            <div className="col" style={{ gap: 6 }}>
              {JEUX_Q.map((qk) => (
                <button
                  key={qk}
                  type="button"
                  className={`pastille${jeuQ === qk ? ' on' : ''}`}
                  style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 12px', height: 'auto' }}
                  onClick={() => setJeuQ(qk)}
                >
                  {t(JEUX_KEYS[qk])}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="zone"
              value={jeuRep}
              onChange={(e) => setJeuRep(e.target.value.slice(0, 140))}
              placeholder={t('chat.gameAnswerPh')}
            />
            <button
              type="button"
              className="cta"
              disabled={!jeuRep.trim()}
              onClick={() => {
                void envoyerJeu('JEU', jeuQ, jeuRep);
                setJeuRep('');
                setFeuilleJeu(false);
              }}
            >
              {t('chat.gameSend')}
            </button>
          </div>
        </div>
      )}

      {menu && (
        <div className="voile" role="dialog" aria-modal="true" aria-label={t('chat.options')} onClick={(e) => { if (e.target === e.currentTarget) setMenu(false); }}>
          <div className="feuille chat-menu-feuille">
            <div className="poignee" />
            <div className="chat-menu-tete">
              <h2>{prenom}</h2>
              <button type="button" className="flt-x" onClick={() => setMenu(false)} aria-label={t('fiche.close')}><XIcon size={18} /></button>
            </div>

            {profilAutre && (
              <button type="button" className="chat-menu-action" onClick={() => { setMenu(false); setFicheOuverte(true); }}>
                <UserIcon size={19} />
                <span>{t('chat.viewProfileFull', { name: prenom })}</span>
                <ChevronRight size={17} />
              </button>
            )}

            <button type="button" className="chat-menu-action" onClick={() => { setMenu(false); setFeuilleSortie(true); }}>
              <CalendarIcon size={19} />
              <span>{t('chat.planOuting', { name: prenom })}</span>
              <ChevronRight size={17} />
            </button>

            <hr className="chat-menu-sep" />
            <small className="chat-menu-lab">{t('chat.modTitle')}</small>

            <button type="button" className="cta ghost" style={{ height: 44, fontSize: 15 }} onClick={bloquer}>
              {t('chat.block', { name: prenom })}
            </button>

            {!confirme ? (
              <button type="button" className="cta ghost" style={{ height: 44, fontSize: 15 }} onClick={() => setConfirme(true)}>
                {t('chat.unmatch', { name: prenom })}
              </button>
            ) : (
              <div className="col" style={{ gap: 8 }}>
                <p className="small" role="alert">{t('chat.unmatchAsk')}</p>
                <button type="button" className="cta rouge" style={{ height: 44, fontSize: 15 }} onClick={defaire}>
                  {t('chat.unmatchYes')}
                </button>
              </div>
            )}

            <label className="small" style={{ fontWeight: 800, marginTop: 4 }} htmlFor="raison">{t('chat.report', { name: prenom })}</label>
            <select id="raison" className="zone" style={{ minHeight: 48, height: 48 }} value={raison} onChange={(e) => setRaison(e.target.value)}>
              <option value="">{t('fiche.pick')}</option>
              {RAISONS.map((k) => <option key={k} value={k}>{t(`rs.${k}`)}</option>)}
            </select>
            <button type="button" className="cta" style={{ height: 44, fontSize: 15 }} disabled={!raison} onClick={signaler}>
              {t('fiche.reportBtn')}
            </button>
          </div>
        </div>
      )}

      {ficheOuverte && profilAutre && (
        <FicheProfil
          sansActions
          voyeurPremium={premium}
          c={profilAutre}
          commun={commun}
          enLigne={enLigne}
          onClose={() => setFicheOuverte(false)}
          onSignale={() => { setFicheOuverte(false); setFini(t('chat.reported', { name: prenom })); }}
        />
      )}

      {feuilleSortie && <FeuilleSortie onClose={() => setFeuilleSortie(false)} onEnvoyer={(v) => actionSortie(() => sb.rpc('proposer_sortie', { p_match: matchId, p_type: v.type, p_lieu: v.lieu, p_quand: v.quand, p_note: v.note || null })).then(() => { void fetch('/api/notif/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matchId, kind: 'sortie' }) }).catch(() => undefined); setFeuilleSortie(false); })} />}
    </>
  );
}


/** Feuille « Proposer une sortie » : type, lieu, date et heure, mot facultatif. */
function FeuilleSortie({ onClose, onEnvoyer }: { onClose: () => void; onEnvoyer: (v: { type: string; lieu: string; quand: string; note: string }) => Promise<void> | void }) {
  const t = useT();
  const [type, setType] = useState('cafe');
  const [lieu, setLieu] = useState('');
  const [quand, setQuand] = useState('');
  const [note, setNote] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const pret = lieu.trim().length >= 3 && quand !== '';
  async function valider(e: React.FormEvent) {
    e.preventDefault();
    if (!pret || envoi) return;
    setEnvoi(true);
    await onEnvoyer({ type, lieu: lieu.trim(), quand: new Date(quand).toISOString(), note: note.trim() });
    setEnvoi(false);
  }
  return (
    <div className="voile" role="dialog" aria-modal="true" aria-labelledby="so-t" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="feuille so-form" onSubmit={valider}>
        <div className="poignee" />
        <h2 id="so-t">{t('so.title')}</h2>
        <p className="small">{t('so.hint')}</p>
        <label>{t('so.kind')}</label>
        <div className="so-types" role="radiogroup" aria-label={t('so.kind')}>{TYPES_SORTIE.map((k) => <button type="button" key={k} role="radio" aria-checked={type === k} className={type === k ? 'on' : undefined} onClick={() => setType(k)}>{t(`so.type.${k}`)}</button>)}</div>
        <label htmlFor="so-lieu">{t('so.place')}</label>
        <input id="so-lieu" value={lieu} maxLength={120} placeholder={t('so.placePh')} onChange={(e) => setLieu(e.target.value)} />
        <label htmlFor="so-quand">{t('so.when')}</label>
        <input id="so-quand" type="datetime-local" value={quand} onChange={(e) => setQuand(e.target.value)} />
        <label htmlFor="so-note">{t('so.note')}</label>
        <textarea id="so-note" rows={2} maxLength={200} value={note} placeholder={t('so.notePh')} onChange={(e) => setNote(e.target.value)} />
        <button className="cta" disabled={!pret || envoi}>{t('so.send')}</button>
      </form>
    </div>
  );
}
