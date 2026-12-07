'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FicheProfil } from '@/components/FicheProfil';
import { FeuilleCadeau } from '@/components/FeuilleCadeau';
import { CadeauPop, useCadeauPop } from '@/components/CadeauPop';
import { EcranMatch } from '@/components/Pile';
import { useT } from '@/components/I18n';
import type { Carte } from '@/components/Pile';
import type { MonProfilAffinite } from '@/lib/affinite';
import { catalogueEnMemoire, fixerSolde } from '@/lib/portefeuilleClient';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { PublicationFiche } from '@/lib/stories';

/** Lien entre le membre connecté et la personne consultée : match, like déjà envoyé, profil déjà passé, ou rien. */
export type LienMembre = 'aucun' | 'like' | 'match' | 'passe';

type Avis = { txt: string; lien?: { href: string; label: string } };

/**
 * Fiche d'un membre ouverte depuis le Fil ou les stories (/profil/<id>) : lecture seule, avec une barre
 * **Like · Message (si match) · Cadeau** et le signalement / blocage. « Retour » revient à l'écran d'origine, ou au
 * Fil si la page a été ouverte directement (lien partagé, notification).
 */
export function FicheMembre({
  c, premium, commun, lien, matchId, publications, moi,
}: {
  c: Carte; premium: boolean; commun?: MonProfilAffinite; lien: LienMembre; matchId?: string | null; publications?: PublicationFiche[];
  /** Mon prénom, ma photo et mon niveau de vérification : l'écran « C'est un match » et le verrouillage des cadeaux Prestige. */
  moi?: { prenom: string; photo: string | null; niveau?: number };
}) {
  const router = useRouter();
  const t = useT();
  const fermer = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back();
    else router.push('/fil');
  };
  const [occupe, setOccupe] = useState(false);
  const [etat, setEtat] = useState<LienMembre>(lien);
  const [conversation, setConversation] = useState<string | null>(matchId ?? null);
  const [avis, setAvis] = useState<Avis | null>(null);
  const [matchOuvert, setMatchOuvert] = useState(false);
  const [cadeauOuvert, setCadeauOuvert] = useState(false);
  const { pop: cadeauPop, jouerEnvoi } = useCadeauPop();
  const [cadeauErr, setCadeauErr] = useState<{ message?: string; code?: string }>();

  // Un avis sans lien disparaît tout seul ; un match reste affiché jusqu'au prochain geste.
  useEffect(() => {
    if (!avis || avis.lien) return;
    const h = setTimeout(() => setAvis(null), 3200);
    return () => clearTimeout(h);
  }, [avis]);
  useEffect(() => { if (cadeauOuvert) setAvis(null); }, [cadeauOuvert]);

  /** Un match ouvre le grand écran (comme depuis Découvrir) ; sans mes infos, un simple avis avec le lien. */
  function creerMatch(id: string | null) {
    setEtat('match');
    setConversation(id);
    setAvis(moi ? null : { txt: t('fiche.matchNow'), lien: id ? { href: `/matchs/${id}`, label: t('fiche.matchOpen') } : { href: '/matchs', label: t('match.see') } });
    setMatchOuvert(true);
  }

  /** Like dating (même appel que la pile de Découvrir : compte actif, compatibilité, 5 likes/jour, match). */
  async function aimer() {
    if (occupe || etat !== 'aucun') return;
    setOccupe(true);
    try {
      const r = await fetch('/api/swipe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: c.id, action: 'like' }) });
      if (r.status === 401) return router.push('/connexion');
      const j = await r.json();
      if (!j.ok) return setAvis({ txt: j.message ?? t('c.actionErr'), lien: j.code === 'limite' ? { href: '/abonnement', label: t('fiche.seePlans') } : undefined });
      if (j.match) creerMatch(j.matchId ?? null);
      else { setEtat('like'); setAvis({ txt: t('fiche.likeSent') }); }
    } catch {
      setAvis({ txt: t('c.netErr') });
    } finally {
      setOccupe(false);
    }
  }

  /**
   * Cadeau d'attention : sans like encore, un seul appel atomique « like + cadeau » (comme depuis Découvrir) ; avec un
   * like déjà envoyé (ou un match), un cadeau « profil » qui remet le profil en avant (un par semaine).
   */
  async function offrir(cadeau: string, message: string) {
    if (occupe) return;
    setOccupe(true);
    setCadeauErr(undefined);
    try {
      let match = false;
      let idMatch: string | null = null;
      let solde: number | undefined;
      if (etat === 'aucun') {
        const r = await fetch('/api/cadeau/aimer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: c.id, cadeau, message }) });
        if (r.status === 401) return router.push('/connexion');
        const j = await r.json();
        if (!j.ok) { setCadeauErr({ message: j.message, code: j.code }); return; }
        match = Boolean(j.match);
        idMatch = j.matchId ?? null;
        solde = j.cadeau?.solde_xof;
      } else {
        const { data, error } = await supabaseBrowser().rpc('envoyer_cadeau', { p_cadeau: cadeau, p_pour: c.id, p_cible_type: 'profil', p_cible_id: c.id, p_message: message || null });
        if (error) {
          // La base lève des erreurs nommées (SQLSTATE P0001) : le code est dans `message`. Rien n'a été débité.
          const code = error.message ?? '';
          const cle = code === 'solde_insuffisant' ? 'fil.giftNoBalance'
            : code === 'limite_cadeaux' || code === 'plafond_atteint' ? 'fil.giftLimit'
            : code === 'cadeau_deja_envoye' ? 'pile.giftDeja'
            : code === 'contact_interdit' ? 'fil.postContact'
            : code === 'certification_requise' ? 'fil.giftVerif'
            : 'fil.giftErr';
          setCadeauErr({ message: t(cle), code: code === 'solde_insuffisant' ? code : undefined });
          return;
        }
        const res = data as { id?: string; solde_xof?: number } | null;
        solde = res?.solde_xof;
        // Push « compte » au destinataire (comme depuis le Fil) ; silencieux en cas d'échec.
        if (res?.id) void fetch('/api/cadeau/notifier', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: res.id }) }).catch(() => undefined);
      }
      if (typeof solde === 'number') fixerSolde(solde);
      setCadeauOuvert(false);
      if (match) creerMatch(idMatch);
      else {
        if (etat === 'aucun') setEtat('like');
        setAvis({ txt: t('fiche.giftSent', { name: c.prenom }) });
        // Grand effet d'envoi du Fil (animation signature pour les Prestige) ; l'écran « C'est un match » prime sinon.
        const offert = catalogueEnMemoire()?.find((x) => x.id === cadeau);
        if (offert) jouerEnvoi(offert);
      }
    } catch {
      setCadeauErr({ message: t('c.netErr') });
    } finally {
      setOccupe(false);
    }
  }

  const actions = etat === 'passe' ? undefined : {
    etat: etat as 'aucun' | 'like' | 'match',
    occupe,
    onLike: () => void aimer(),
    onCadeau: () => setCadeauOuvert(true),
    onMessage: etat === 'match' ? () => router.push(conversation ? `/matchs/${conversation}` : '/matchs') : undefined,
  };

  return (
    <main className="mb">
      <FicheProfil
        sansActions
        voyeurPremium={premium}
        c={c}
        commun={commun}
        enLigne={Boolean(c.en_ligne)}
        onClose={fermer}
        onSignale={fermer}
        publications={publications}
        actions={actions}
      />
      {avis && (
        <div className="fiche-avis" role="status">
          <span>{avis.txt}</span>
          {avis.lien && <Link href={avis.lien.href} className="fiche-avis-lien">{avis.lien.label}</Link>}
        </div>
      )}
      {matchOuvert && (
        <EcranMatch c={c} moi={moi ?? { prenom: '', photo: null }} matchId={conversation} onClose={() => setMatchOuvert(false)} />
      )}
      {cadeauPop && <CadeauPop pop={cadeauPop} />}
      {cadeauOuvert && (
        <FeuilleCadeau
          prenom={c.prenom}
          envoi={occupe}
          verifie={(moi?.niveau ?? 3) >= 3}
          erreur={cadeauErr?.message}
          sansBalance={cadeauErr?.code === 'solde_insuffisant'}
          onClose={() => { setCadeauOuvert(false); setCadeauErr(undefined); }}
          onEnvoyer={offrir}
        />
      )}
    </main>
  );
}
