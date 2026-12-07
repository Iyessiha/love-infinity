import Link from 'next/link';
import { ChevronLeft, WalletIcon } from '@/components/Icons';
import { requireComplet } from '@/lib/auth';
import { getT } from '@/lib/lang';
import { MemberNav } from '@/components/MemberNav';
import { Portefeuille, type AmbassadeurResume, type MouvementRow, type ParamsPortefeuille, type RechargeRow, type RetraitRow } from '@/components/Portefeuille';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

/** Portefeuille : lecture seule (RLS propriétaire). Toutes les écritures passent par des RPC ou le webhook signé.
 *  solde_xof = crédits (recharges, pour offrir) · gains_xof = gains (cadeaux reçus, pour retirer). */
export default async function PagePortefeuille({ searchParams }: { searchParams: Promise<{ paiement?: string }> }) {
  const { paiement } = await searchParams;
  const t = await getT();
  const { supabase, user } = await requireComplet();
  const [{ data: p }, { data: pw }, { data: params }, { data: retraits }, { data: mouvements }, { data: recharges }, { data: amb }, { data: ambGains }, { data: ambRetraits }] = await Promise.all([
    supabase.from('profiles').select('pays,verification_level').eq('id', user.id).maybeSingle(),
    supabase.from('portefeuilles').select('solde_xof,gains_xof,en_attente_retrait_xof,total_recharge_xof,total_recu_xof').eq('user_id', user.id).maybeSingle(),
    supabase.rpc('parametres_membres'),
    supabase.from('retraits').select('id,montant_xof,methode,coordonnees,statut,echeance_le,traite_le,motif_refus,cree_le').eq('user_id', user.id).order('cree_le', { ascending: false }).limit(10),
    supabase.from('portefeuille_mouvements').select('type,montant_xof,solde_apres_xof,libelle,cree_le,cadeau_id').eq('user_id', user.id).order('cree_le', { ascending: false }).limit(50),
    // Compartiment « recharges » : les dépôts GeniusPay, tous statuts (en cours, crédités, échoués).
    supabase.from('recharges').select('id,montant_xof,statut,cree_le,paye_le').eq('user_id', user.id).order('cree_le', { ascending: false }).limit(10),
    // Programme ambassadeur (ledger séparé) : juste le disponible, pour renvoyer vers sa page.
    supabase.from('ambassadeurs').select('statut').eq('user_id', user.id).maybeSingle(),
    supabase.from('ambassadeur_gains').select('montant_xof').eq('ambassadeur_id', user.id),
    supabase.from('ambassadeur_retraits').select('montant_xof,statut').eq('ambassadeur_id', user.id).in('statut', ['en_attente', 'paye']),
  ]);
  const ambassadeur: AmbassadeurResume = amb
    ? { statut: amb.statut as 'en_attente' | 'actif' | 'refuse' | 'suspendu', disponibleXof: Math.max(0, (ambGains ?? []).reduce((a, g) => a + g.montant_xof, 0) - (ambRetraits ?? []).reduce((a, r) => a + r.montant_xof, 0)) }
    : null;
  const pr = (params ?? { retrait_min_xof: 10000, retrait_delai_jours: 7, retrait_niveau: 3 }) as ParamsPortefeuille;

  // Illustration des cadeaux de l'historique (lecture RLS : uniquement mes cadeaux envoyés/reçus).
  const lignes = (mouvements ?? []) as MouvementRow[];
  const idsCadeaux = [...new Set(lignes.map((m) => m.cadeau_id).filter((x): x is string => Boolean(x)))];
  const { data: cadeaux } = idsCadeaux.length
    ? await supabase.from('cadeaux').select('id,cadeau_id').in('id', idsCadeaux)
    : { data: [] as { id: string; cadeau_id: string }[] };
  const idsCatalogue = [...new Set((cadeaux ?? []).map((c) => c.cadeau_id))];
  const { data: catalogue } = idsCatalogue.length
    ? await supabase.from('cadeaux_catalogue').select('id,icone').in('id', idsCatalogue)
    : { data: [] as { id: string; icone: string }[] };
  const iconeDuCatalogue = new Map((catalogue ?? []).map((c) => [c.id, c.icone]));
  const iconeParCadeau = new Map((cadeaux ?? []).map((c) => [c.id, iconeDuCatalogue.get(c.cadeau_id)]));
  const mouvementsIcones = lignes.map((m) => ({ ...m, icone: m.cadeau_id ? iconeParCadeau.get(m.cadeau_id) : undefined }));

  return (
    <>
      <main className="mb">
        <header className="mb-top">
          <Link className="mb-ico" href="/moi" aria-label={t('c.back')}><ChevronLeft /></Link>
          <h1><WalletIcon size={24} /> {t('pw.title')}</h1>
        </header>

        <Portefeuille
          solde={pw?.solde_xof ?? 0}
          gains={pw?.gains_xof ?? 0}
          enAttente={pw?.en_attente_retrait_xof ?? 0}
          totalRecharge={pw?.total_recharge_xof ?? 0}
          totalRecu={pw?.total_recu_xof ?? 0}
          niveau={p?.verification_level ?? 0}
          pays={p?.pays ?? null}
          params={pr}
          retraits={(retraits ?? []) as RetraitRow[]}
          recharges={(recharges ?? []) as RechargeRow[]}
          ambassadeur={ambassadeur}
          mouvements={mouvementsIcones}
          paiement={paiement === 'ok' || paiement === 'echec' ? paiement : undefined}
        />
      </main>
      <MemberNav actif="moi" />
    </>
  );
}
