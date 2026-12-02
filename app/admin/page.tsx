import AdminOverview, { type InnovationsStats } from '@/components/AdminOverview';
import { requireAdmin, type Stats } from '@/lib/admin';

/** Tableau de bord : chiffres clés, courbe d'inscriptions, adoption des innovations et files à traiter. */
export default async function Admin() {
  const { supabase, user } = await requireAdmin();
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

  return <AdminOverview s={data as Stats} innovations={innovations} email={user.email} lien={process.env.NEXT_PUBLIC_ADMIN_DASHBOARD_URL} />;
}
