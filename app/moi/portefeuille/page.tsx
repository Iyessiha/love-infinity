import Link from 'next/link';
import { ChevronLeft, WalletIcon } from '@/components/Icons';
import { requireComplet } from '@/lib/auth';
import { getT } from '@/lib/lang';
import { MemberNav } from '@/components/MemberNav';
import { Portefeuille, type MouvementRow, type ParamsPortefeuille, type RetraitRow } from '@/components/Portefeuille';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

/** Portefeuille : lecture seule (RLS propriétaire). Toutes les écritures passent par des RPC ou le webhook signé. */
export default async function PagePortefeuille({ searchParams }: { searchParams: Promise<{ paiement?: string }> }) {
  const { paiement } = await searchParams;
  const t = await getT();
  const { supabase, user } = await requireComplet();
  const [{ data: p }, { data: pw }, { data: params }, { data: retraits }, { data: mouvements }] = await Promise.all([
    supabase.from('profiles').select('pays,verification_level').eq('id', user.id).maybeSingle(),
    supabase.from('portefeuilles').select('solde_xof,en_attente_retrait_xof,total_recharge_xof,total_recu_xof').eq('user_id', user.id).maybeSingle(),
    supabase.rpc('parametres_membres'),
    supabase.from('retraits').select('id,montant_xof,methode,coordonnees,statut,echeance_le,traite_le,motif_refus,cree_le').eq('user_id', user.id).order('cree_le', { ascending: false }).limit(10),
    supabase.from('portefeuille_mouvements').select('type,montant_xof,solde_apres_xof,libelle,cree_le').eq('user_id', user.id).order('cree_le', { ascending: false }).limit(50),
  ]);
  const pr = (params ?? { retrait_min_xof: 10000, retrait_delai_jours: 7, retrait_niveau: 3 }) as ParamsPortefeuille;

  return (
    <>
      <main className="mb">
        <header className="mb-top">
          <Link className="mb-ico" href="/moi" aria-label={t('c.back')}><ChevronLeft /></Link>
          <h1><WalletIcon size={24} /> {t('pw.title')}</h1>
        </header>

        <Portefeuille
          solde={pw?.solde_xof ?? 0}
          enAttente={pw?.en_attente_retrait_xof ?? 0}
          totalRecharge={pw?.total_recharge_xof ?? 0}
          totalRecu={pw?.total_recu_xof ?? 0}
          niveau={p?.verification_level ?? 0}
          pays={p?.pays ?? null}
          params={pr}
          retraits={(retraits ?? []) as RetraitRow[]}
          mouvements={(mouvements ?? []) as MouvementRow[]}
          paiement={paiement === 'ok' || paiement === 'echec' ? paiement : undefined}
        />
      </main>
      <MemberNav actif="moi" />
    </>
  );
}
