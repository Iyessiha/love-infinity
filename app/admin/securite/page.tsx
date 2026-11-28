import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { dateHeure, nombre, requireAdmin } from '@/lib/admin';

async function classer(formData: FormData) {
  'use server';
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('classer_aide_sortie', { p_id: String(formData.get('id')) });
  revalidatePath('/admin', 'layout');
  redirect(`/admin/securite?m=${error ? 'erreur' : 'ok'}`);
}

const TYPES: Record<string, string> = { cafe: 'Café', restaurant: 'Restaurant', bar: 'Bar', balade: 'Balade', evenement: 'Événement', autre: 'Autre' };

export default async function Securite({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  const { supabase } = await requireAdmin();
  const { data: alertes } = await supabase
    .from('sorties')
    .select('id, match_id, proposeur, type, lieu, quand, bilan_proposeur, bilan_autre, matches(user_a, user_b)')
    .eq('statut', 'accepte').eq('aide_traitee', false)
    .or('bilan_proposeur.eq.aide,bilan_autre.eq.aide')
    .order('quand', { ascending: false });
  type Ligne = { id: string; proposeur: string; type: string; lieu: string; quand: string; bilan_proposeur: string | null; bilan_autre: string | null; matches: { user_a: string; user_b: string } | { user_a: string; user_b: string }[] | null };
  const lignes = (alertes ?? []) as unknown as Ligne[];
  const paire = (l: Ligne) => (Array.isArray(l.matches) ? l.matches[0] : l.matches);
  const ids = [...new Set(lignes.flatMap((l) => { const p = paire(l); return p ? [p.user_a, p.user_b] : []; }))];
  const { data: profils } = ids.length ? await supabase.from('profiles').select('id, prenom, nom').in('id', ids) : { data: [] as { id: string; prenom: string | null; nom: string | null }[] };
  const nom = new Map((profils ?? []).map((p) => [p.id, `${p.prenom ?? ''} ${p.nom ?? ''}`.trim() || 'Sans nom']));

  return (
    <>
      <header>
        <h1>Alertes après rendez-vous ({nombre(lignes.length)})</h1>
        <p className="lede">Un membre a répondu « j’ai besoin d’aide » après une sortie. Ouvre la fiche des deux membres, contacte la personne si besoin et suspends l’autre membre en cas de danger.</p>
      </header>
      {m === 'ok' && <div className="adm-ok" role="status">Alerte classée.</div>}
      {m === 'erreur' && <div className="adm-alert" role="status">Action impossible. Recharge la page et réessaie.</div>}
      {lignes.length === 0 && <div className="adm-card"><p className="adm-empty">Aucune alerte à traiter.</p></div>}
      {lignes.map((l) => {
        const p = paire(l);
        const demandeur = l.bilan_proposeur === 'aide' ? l.proposeur : p ? (p.user_a === l.proposeur ? p.user_b : p.user_a) : '';
        const autre = p ? (p.user_a === demandeur ? p.user_b : p.user_a) : '';
        return (
          <section className="adm-card" key={l.id}>
            <h2 style={{ margin: 0 }}>{TYPES[l.type] ?? l.type} · {l.lieu}</h2>
            <p>Rendez-vous du {dateHeure(l.quand)}.</p>
            <p><b>A demandé de l’aide :</b> <Link href={`/admin/membres/${demandeur}`}>{nom.get(demandeur) ?? 'Compte supprimé'}</Link> · <b>Rencontré :</b> <Link href={`/admin/membres/${autre}`}>{nom.get(autre) ?? 'Compte supprimé'}</Link></p>
            <form action={classer}><input type="hidden" name="id" value={l.id} /><button className="adm-btn" type="submit">Classer comme traité</button></form>
          </section>
        );
      })}
    </>
  );
}
