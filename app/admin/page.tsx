import AdminOverview, { type InnovationsStats } from '@/components/AdminOverview';
import { requireAdmin, type Stats } from '@/lib/admin';
import { ageCeJour, estAnniversaire } from '@/lib/anniversaire';

/** Tableau de bord : chiffres clés, courbe d'inscriptions, entonnoir d'inscription, adoption des innovations et files à traiter. */
export default async function Admin({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const { supabase, user } = await requireAdmin();
  const { periode: periodeBrut } = await searchParams;
  const periode = periodeBrut === '7' ? 7 : 30;
  const { data, error } = await supabase.rpc('admin_stats');
  if (error || !data) {
    return (
      <>
        <h1>Vue d’ensemble</h1>
        <div className="adm-alert" role="alert">Les statistiques n’ont pas pu être chargées. Recharge la page. Si le problème continue, vérifie que les migrations Supabase sont appliquées.</div>
      </>
    );
  }

  let innovations: InnovationsStats = { vocaux: 0, diaspora: 0, parrainagesValides: 0, parrainagesTotal: 0 };
  try {
    const [{ count: vocaux }, { count: diaspora }, { count: parrainagesTotal }, { count: parrainagesValides }] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).not('vocal_path', 'is', null),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).or('origine_pays.not.is.null,sejour_pays.not.is.null'),
      supabase.from('parrainages').select('id', { count: 'exact', head: true }),
      supabase.from('parrainages').select('id', { count: 'exact', head: true }).not('recompense_le', 'is', null),
    ]);
    innovations = {
      vocaux: vocaux ?? 0,
      diaspora: diaspora ?? 0,
      parrainagesValides: parrainagesValides ?? 0,
      parrainagesTotal: parrainagesTotal ?? 0,
    };
  } catch { /* 0050 non encore appliquée */ }

  // Anniversaires du jour (comptes actifs) : prénom et âge seulement, lien vers la fiche.
  let anniversaires: { id: string; prenom: string | null; age: number | null }[] = [];
  try {
    const { data: anniv } = await supabase.from('profiles').select('id,prenom,birth_date').eq('account_status', 'active').not('birth_date', 'is', null).limit(5000);
    anniversaires = (anniv ?? []).filter((m) => estAnniversaire(m.birth_date)).map((m) => ({ id: m.id, prenom: m.prenom, age: ageCeJour(m.birth_date) }));
  } catch { /* non critique */ }

  return <AdminOverview s={data as Stats} innovations={innovations} anniversaires={anniversaires} email={user.email} lien={process.env.NEXT_PUBLIC_ADMIN_DASHBOARD_URL} periode={periode} />;
}
