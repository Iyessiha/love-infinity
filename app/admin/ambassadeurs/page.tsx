import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { dateHeure, fcfa, requireAdmin } from '@/lib/admin';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

async function gererAmbassadeur(formData: FormData) {
  'use server';
  await requireAdmin();
  const userId = String(formData.get('user_id'));
  const statut = String(formData.get('statut'));
  const db = supabaseAdmin();
  await db.from('ambassadeurs').update({
    statut,
    valide_le: statut === 'actif' ? new Date().toISOString() : null,
  }).eq('user_id', userId);
  revalidatePath('/admin/ambassadeurs');
  redirect('/admin/ambassadeurs');
}

async function gererRetrait(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id'));
  const statut = String(formData.get('statut'));
  const db = supabaseAdmin();
  await db.from('ambassadeur_retraits').update({
    statut,
    paye_le: statut === 'paye' ? new Date().toISOString() : null,
  }).eq('id', id);
  revalidatePath('/admin/ambassadeurs');
  redirect('/admin/ambassadeurs');
}

export default async function AdminAmbassadeurs() {
  await requireAdmin();
  const db = supabaseAdmin();
  let demandes: { user_id: string; statut: string; reseau_social: string; telephone_momo: string; created_at: string }[] = [];
  let retraits: { id: string; ambassadeur_id: string; montant_xof: number; telephone_momo: string; statut: string; created_at: string }[] = [];
  try {
    const [{ data: a }, { data: r }] = await Promise.all([
      db.from('ambassadeurs').select('user_id,statut,reseau_social,telephone_momo,created_at').order('created_at', { ascending: false }).limit(100),
      db.from('ambassadeur_retraits').select('id,ambassadeur_id,montant_xof,telephone_momo,statut,created_at').order('created_at', { ascending: false }).limit(100),
    ]);
    demandes = a ?? [];
    retraits = r ?? [];
  } catch { /* 0051 non encore appliquée */ }

  return (
    <>
      <header>
        <h1>Ambassadeurs rémunérés</h1>
        <p className="lede">50 FCFA par inscription vérifiée (Selfie) + 5 % sur le 1er abonnement. Seuil de retrait : 2 500 FCFA.</p>
      </header>

      <section className="adm-card">
        <h2>Demandes de retrait Mobile Money ({retraits.filter((r) => r.statut === 'en_attente').length} en attente)</h2>
        {retraits.length === 0 ? <p className="adm-empty">Aucune demande de retrait.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Date</th><th>Montant</th><th>Mobile Money</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>
              {retraits.map((r) => (
                <tr key={r.id}>
                  <td>{dateHeure(r.created_at)}</td>
                  <td><b>{fcfa(r.montant_xof)}</b></td>
                  <td>{r.telephone_momo}</td>
                  <td><span className={`adm-pill ${r.statut === 'paye' ? 'good' : r.statut === 'refuse' ? 'bad' : 'warn'}`}>{r.statut}</span></td>
                  <td>
                    {r.statut === 'en_attente' && (
                      <form action={gererRetrait} className="adm-row" style={{ gap: 6 }}>
                        <input type="hidden" name="id" value={r.id} />
                        <button className="adm-btn" name="statut" value="paye">Marquer payé</button>
                        <button className="adm-btn ghost" name="statut" value="refuse">Refuser</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>

      <section className="adm-card">
        <h2>Ambassadeurs & candidatures ({demandes.length})</h2>
        {demandes.length === 0 ? <p className="adm-empty">Aucune candidature.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Date</th><th>Réseau social</th><th>Mobile Money</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>
              {demandes.map((d) => (
                <tr key={d.user_id}>
                  <td>{dateHeure(d.created_at)}</td>
                  <td>{d.reseau_social}</td>
                  <td>{d.telephone_momo}</td>
                  <td><span className={`adm-pill ${d.statut === 'actif' ? 'good' : d.statut === 'refuse' ? 'bad' : 'warn'}`}>{d.statut}</span></td>
                  <td>
                    <form action={gererAmbassadeur} className="adm-row" style={{ gap: 6 }}>
                      <input type="hidden" name="user_id" value={d.user_id} />
                      {d.statut !== 'actif' && <button className="adm-btn" name="statut" value="actif">Activer</button>}
                      {d.statut === 'en_attente' && <button className="adm-btn ghost" name="statut" value="refuse">Refuser</button>}
                      {d.statut === 'actif' && <button className="adm-btn danger" name="statut" value="suspendu">Suspendre</button>}
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
