'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ComponentType } from 'react';
import { Check, ChevronRight, CompassIcon, CrownIcon, GiftIcon, HeartIcon, ImageIcon, MegaphoneIcon, MsgIcon, ShieldIcon, SparklesIcon, WalletIcon, XIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import { supabaseBrowser } from '@/lib/supabase/client';

/** Événement fenêtre : ouvrir le guide (bouton « Ton parcours » de /moi). */
export const EVT_GUIDE = 'li-guide';
const FERME = 'li-guide-ferme';
/** Pages où le guide peut s'ouvrir tout seul (jamais au-dessus d'une conversation). */
const HUBS = new Set(['/decouvrir', '/fil', '/likes', '/matchs', '/moi', '/vip', '/abonnement']);

export type Parcours = {
  prenom: string; actif: boolean; tuto_vu: boolean; guide_vu: boolean;
  profil: boolean; verifie: boolean; certifie: boolean; like: boolean; match: boolean; message: boolean; story: boolean;
  recharge: boolean; cadeau_envoye: boolean; cadeau_recu: boolean; ambassadeur: boolean; ambassadeur_actif: boolean; parrainage: boolean; abo: boolean;
};
type Icone = ComponentType<{ size?: number }>;

/** État du membre (RPC `mon_parcours`) : ce qu'il a déjà fait, étape par étape. */
export async function chargerParcours(): Promise<Parcours | null> {
  const { data } = await supabaseBrowser().rpc('mon_parcours');
  return (data as unknown as Parcours | null) ?? null;
}

/** L'application en six cartes : où aller, et ce qu'on y gagne. */
export const CARTES: { href: string; t: string; p: string; icone: Icone }[] = [
  { href: '/decouvrir', t: 'guide.c.discover.t', p: 'guide.c.discover.p', icone: CompassIcon },
  { href: '/fil', t: 'guide.c.fil.t', p: 'guide.c.fil.p', icone: SparklesIcon },
  { href: '/likes', t: 'guide.c.likes.t', p: 'guide.c.likes.p', icone: HeartIcon },
  { href: '/matchs', t: 'guide.c.msgs.t', p: 'guide.c.msgs.p', icone: MsgIcon },
  { href: '/moi/portefeuille', t: 'guide.c.me.t', p: 'guide.c.me.p', icone: WalletIcon },
  { href: '/moi/ambassadeur', t: 'guide.c.amb.t', p: 'guide.c.amb.p', icone: MegaphoneIcon },
];

/** Les huit étapes du parcours, dans l'ordre où elles débloquent le reste de l'app. */
export const ETAPES: { cle: keyof Parcours; t: string; p: string; href: string; icone: Icone }[] = [
  { cle: 'profil', t: 'guide.s.profil.t', p: 'guide.s.profil.p', href: '/moi/modifier', icone: ImageIcon },
  { cle: 'certifie', t: 'guide.s.certifie.t', p: 'guide.s.certifie.p', href: '/verification/document', icone: ShieldIcon },
  { cle: 'like', t: 'guide.s.like.t', p: 'guide.s.like.p', href: '/decouvrir', icone: HeartIcon },
  { cle: 'story', t: 'guide.s.story.t', p: 'guide.s.story.p', href: '/fil', icone: SparklesIcon },
  { cle: 'message', t: 'guide.s.message.t', p: 'guide.s.message.p', href: '/matchs', icone: MsgIcon },
  { cle: 'cadeau_envoye', t: 'guide.s.cadeau.t', p: 'guide.s.cadeau.p', href: '/moi/portefeuille', icone: GiftIcon },
  { cle: 'ambassadeur', t: 'guide.s.amb.t', p: 'guide.s.amb.p', href: '/moi/ambassadeur', icone: MegaphoneIcon },
  { cle: 'abo', t: 'guide.s.abo.t', p: 'guide.s.abo.p', href: '/abonnement', icone: CrownIcon },
];

const nbFaites = (e: Parcours | null) => (e ? ETAPES.filter((x) => e[x.cle]).length : 0);
const prochaineEtape = (e: Parcours | null) => ETAPES.find((x) => !e?.[x.cle]) ?? null;

/**
 * Guide « Découvrir l'app » : une feuille qui montre l'application en six cartes et le parcours du membre en huit étapes,
 * cochées en direct depuis la base. S'ouvre une fois tout seul (après le tutoriel de Découvrir), puis depuis /moi.
 */
export function GuideApp() {
  const t = useT();
  const path = usePathname();
  const surHub = HUBS.has(path);
  const [etat, setEtat] = useState<Parcours | null>(null);
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => {
    if (!surHub) return;
    let vivant = true;
    void chargerParcours().then((p) => {
      if (!vivant || !p) return;
      setEtat(p);
      let dejaFerme = false;
      try { dejaFerme = sessionStorage.getItem(FERME) === '1'; } catch { /* stockage bloqué */ }
      if (p.actif && p.tuto_vu && !p.guide_vu && !dejaFerme) setOuvert(true);
    });
    return () => { vivant = false; };
  }, [surHub, path]);

  useEffect(() => {
    const ouvrir = () => { void chargerParcours().then((p) => { if (p) setEtat(p); }); setOuvert(true); };
    window.addEventListener(EVT_GUIDE, ouvrir);
    return () => window.removeEventListener(EVT_GUIDE, ouvrir);
  }, []);

  useEffect(() => {
    if (!ouvert) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') fermer(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);

  function fermer() {
    setOuvert(false);
    try { sessionStorage.setItem(FERME, '1'); } catch { /* stockage bloqué */ }
    setEtat((e) => (e ? { ...e, guide_vu: true } : e));
    // Vu une fois : ne plus jamais s'ouvrir tout seul (le bouton de /moi le rouvre à la demande).
    void supabaseBrowser().rpc('guide_termine').then(undefined, () => undefined);
  }

  if (!ouvert || !etat) return null;
  const faites = nbFaites(etat);
  const suivante = prochaineEtape(etat);
  const progression = t('guide.progress', { n: faites, total: ETAPES.length });

  return (
    <div className="fil-feuille guide-feuille" role="dialog" aria-modal="true" aria-label={t('guide.title', { name: etat.prenom })} onClick={(e) => { if (e.target === e.currentTarget) fermer(); }}>
      <div className="fil-feuille-in" onClick={(e) => e.stopPropagation()}>
        <div className="fil-comp-tete">
          <h2>{t('guide.title', { name: etat.prenom || '' })}</h2>
          <button type="button" className="fil-comp-x" aria-label={t('guide.close')} onClick={fermer}><XIcon size={18} /></button>
        </div>
        <p>{t('guide.sub')}</p>

        <div className="guide-progression">
          <div className="guide-barre" aria-hidden="true"><i style={{ width: `${Math.round((faites / ETAPES.length) * 100)}%` }} /></div>
          <b>{progression}</b>
        </div>

        <h3 className="guide-sous-titre">{t('guide.mapT')}</h3>
        <ul className="guide-cartes">
          {CARTES.map((c) => (
            <li key={c.href}>
              <Link href={c.href} onClick={fermer}>
                <span className="guide-ico" aria-hidden="true"><c.icone size={18} /></span>
                <div><b>{t(c.t)}</b><small>{t(c.p)}</small></div>
              </Link>
            </li>
          ))}
        </ul>

        <h3 className="guide-sous-titre">{t('guide.stepsT')}</h3>
        <ol className="guide-etapes">
          {ETAPES.map((e, i) => {
            const fait = Boolean(etat[e.cle]);
            const estSuivante = suivante?.cle === e.cle;
            return (
              <li key={String(e.cle)} className={fait ? 'fait' : ''}>
                {fait ? <span className="guide-check" aria-hidden="true"><Check size={14} /></span> : <span className="guide-num" aria-hidden="true">{i + 1}</span>}
                <div><b>{t(e.t)}</b><small>{t(e.p)}</small></div>
                {!fait && (
                  <Link href={e.href} onClick={fermer} className={estSuivante ? 'guide-cta' : 'guide-lien'}>
                    {estSuivante ? t('guide.next') : t('guide.go')} <ChevronRight size={14} />
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        <div className="fil-comp-actions">
          <button type="button" className="annule" style={suivante ? undefined : { gridColumn: '1 / -1' }} onClick={fermer}>{t('guide.later')}</button>
          {suivante && <Link href={suivante.href} className="fil-publier" onClick={fermer}>{t('guide.done')}</Link>}
        </div>
      </div>
    </div>
  );
}

/** Carte « Ton parcours » de /moi : la progression et un bouton pour rouvrir le guide. */
export function CarteParcours() {
  const t = useT();
  const [etat, setEtat] = useState<Parcours | null>(null);
  useEffect(() => { let vivant = true; void chargerParcours().then((p) => { if (vivant) setEtat(p); }); return () => { vivant = false; }; }, []);
  if (!etat) return null;
  const faites = nbFaites(etat);
  return (
    <section className="guide-carte-moi" aria-label={t('guide.stepsT')}>
      <div className="row"><b>{t('guide.stepsT')}</b><span className="sp" /><span className="small">{t('guide.progress', { n: faites, total: ETAPES.length })}</span></div>
      <div className="guide-barre" aria-hidden="true"><i style={{ width: `${Math.round((faites / ETAPES.length) * 100)}%` }} /></div>
      <button type="button" className="cta ghost" style={{ height: 44, fontSize: 15 }} onClick={() => window.dispatchEvent(new Event(EVT_GUIDE))}>
        {faites === ETAPES.length ? t('guide.reopen') : t('guide.continue')}
      </button>
    </section>
  );
}
