import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { dateCourte, nombre, pays, requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';
const masque = (e: string) => { const [u, d] = e.split('@'); return `${u.slice(0, 2)}***@${d ?? ''}`; };

export default async function Attente() {
  await requireAdmin();
  const db = supabaseAdmin();
  const [{ data: tout }, { count }] = await Promise.all([
    db.from('waitlist').select('email_canonical,country,created_at').order('created_at', { ascending: false }).limit(500),
    db.from('waitlist').select('email_canonical', { count: 'exact', head: true }),
  ]);
  const liste = tout ?? [];
  const parPays = new Map<string, number>();
  liste.forEach((w) => parPays.set(w.country, (parPays.get(w.country) ?? 0) + 1));
  const rang = [...parPays.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <>
      <header>
        <h1>Liste d’attente ({nombre(count)})</h1>
        <p className="lede">Personnes hors Côte d’Ivoire qui veulent être prévenues de l’ouverture dans leur pays. Les emails sont masqués ici ; l’export contient les adresses complètes, à utiliser uniquement pour annoncer l’ouverture.</p>
      </header>
      <div className="adm-row">
        <Link className="adm-btn" href="/admin/attente/export" prefetch={false}>Exporter en CSV</Link>
      </div>
      <div className="adm-tiles">
        {rang.slice(0, 6).map(([c, n]) => <div key={c} className="adm-tile"><b>{nombre(n)}</b><span>{pays(c)}</span></div>)}
      </div>
      <div className="adm-card">
        {liste.length === 0 ? <p className="adm-empty">Personne en attente pour l’instant.</p> : (
          <div className="adm-table-wrap">
            <table>
              <thead><tr><th>Email</th><th>Pays</th><th>Inscrit le</th></tr></thead>
              <tbody>{liste.slice(0, 100).map((w) => <tr key={w.email_canonical}><td>{masque(w.email_canonical)}</td><td>{pays(w.country)}</td><td>{dateCourte(w.created_at)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
