import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { dateHeure, fcfa, requireAdmin } from '@/lib/admin';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { STATUT_AMBASSADEUR } from '@/lib/ambassadeur';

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
  revalidatePath('/admin', 'layout');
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
  revalidatePath('/admin', 'layout');
  redirect('/admin/ambassadeurs');
}

const MESSAGES: Record<string, string> = {
  ajoute_actif: 'Membre ajouté comme ambassadeur et activé : il peut déjà parrainer et voir son espace sur « Mon compte ».',
  ajoute_attente: 'Membre ajouté : sa fiche est « en attente », active-la quand tu veux depuis la liste.',
  erreur: 'L’enregistrement a échoué. Recharge la page et réessaie.',
};

const PILLE: Record<string, string> = { actif: 'good', refuse: 'bad', suspendu: 'bad', en_attente: 'warn' };

type Ambassadeur = { user_id: string; statut: string; pays: string; reseau_social: string; telephone_momo: string; created_at: string; valide_le: string | null };
type Profil = { id: string; prenom: string | null; nom: string | null; ville: string | null; phone_country: string | null; verification_level: number; account_status: string };

export default async function AdminAmbassadeurs({ searchParams }: { searchParams: Promise<{ m?: string; d?: string }> }) {
  const sp = await searchParams;
  await requireAdmin();
  const db = supabaseAdmin();
  let demandes: Ambassadeur[] = [];
  let retraits: { id: string; ambassadeur_id: string; montant_xof: number; telephone_momo: string; statut: string; created_at: string }[] = [];
  let profils = new Map<string, Profil>();
  let gains = new Map<string, number>();
  let tableAbsente = false;
  try {
    const [{ data: a }, { data: r }] = await Promise.all([
      db.from('ambassadeurs').select('user_id,statut,pays,reseau_social,telephone_momo,created_at,valide_le').order('created_at', { ascending: false }).limit(200),
      db.from('ambassadeur_retraits').select('id,ambassadeur_id,montant_xof,telephone_momo,statut,created_at').order('created_at', { ascending: false }).limit(100),
    ]);
    demandes = (a ?? []) as Ambassadeur[];
    retraits = (r ?? []) as typeof retraits;
    const ids = [...new Set([...demandes.map((d) => d.user_id), ...retraits.map((r) => r.ambassadeur_id)])];
    if (ids.length) {
      const [{ data: ps }, { data: gs }] = await Promise.all([
        db.from('profiles').select('id,prenom,nom,ville,phone_country,verification_level,account_status').in('id', ids),
        db.from('ambassadeur_gains').select('ambassadeur_id,montant_xof').in('ambassadeur_id', ids),
      ]);
      profils = new Map(((ps ?? []) as Profil[]).map((p) => [p.id, p]));
      for (const g of gs ?? []) gains.set(g.ambassadeur_id, (gains.get(g.ambassadeur_id) ?? 0) + Number(g.montant_xof));
    }
  } catch (e) {
    // Table absente : la migration 0051 n'a pas été appliquée sur ce projet.
    tableAbsente = (e as { code?: string })?.code === '42P01';
  }

  const nomDe = (id: string) => {
    const p = profils.get(id);
    return p ? `${p.prenom ?? '—'} ${p.nom ?? ''}`.trim() : 'Membre supprimé';
  };
  const actifs = demandes.filter((d) => d.statut === 'actif').length;
  const enAttente = demandes.filter((d) => d.statut === 'en_attente').length;

  return (
    <>
      <header className="adm-row">
        <div>
          <h1>Ambassadeurs rémunérés</h1>
          <p className="lede">50 FCFA par inscription vérifiée (Selfie) + 5 % sur le 1er abonnement. Seuil de retrait : 2 500 FCFA.</p>
        </div>
        <div className="adm-sp" />
        <Link className="adm-btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href="/admin/ambassadeurs/ajouter">+ Ajouter un membre</Link>
      </header>

      {tableAbsente && (
        <div className="adm-alert" role="alert">
          La table <code>ambassadeurs</code> n’existe pas sur ce projet Supabase : applique la migration <code>0051_ambassadeurs.sql</code> (Supabase → SQL Editor, ou <code>supabase db push</code>) avant d’ajouter un ambassadeur.
        </div>
      )}
      {sp.m && MESSAGES[sp.m] && (
        <div className={sp.m === 'erreur' ? 'adm-alert' : 'adm-ok'} role="status">
          {MESSAGES[sp.m]}
          {sp.m === 'erreur' && sp.d && <div style={{ marginTop: 6, fontSize: 13 }}><b>Détail base :</b> <code>{sp.d}</code></div>}
        </div>
      )}

      <div className="adm-tiles">
        <div className="adm-tile good"><b>{actifs}</b><span>Ambassadeurs actifs</span></div>
        <div className={`adm-tile ${enAttente ? 'warn' : ''}`}><b>{enAttente}</b><span>Candidatures en attente</span></div>
        <div className={`adm-tile ${retraits.some((r) => r.statut === 'en_attente') ? 'warn' : 'good'}`}><b>{retraits.filter((r) => r.statut === 'en_attente').length}</b><span>Retraits à payer</span></div>
      </div>

      <section className="adm-card">
        <h2>Demandes de retrait Mobile Money ({retraits.filter((r) => r.statut === 'en_attente').length} en attente)</h2>
        {retraits.length === 0 ? <p className="adm-empty">Aucune demande de retrait.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Date</th><th>Ambassadeur</th><th>Montant</th><th>Mobile Money</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>
              {retraits.map((r) => (
                <tr key={r.id}>
                  <td>{dateHeure(r.created_at)}</td>
                  <td><Link href={`/admin/membres/${r.ambassadeur_id}`}>{nomDe(r.ambassadeur_id)}</Link></td>
                  <td><b>{fcfa(r.montant_xof)}</b></td>
                  <td>{r.telephone_momo}</td>
                  <td><span className={`adm-pill ${r.statut === 'paye' ? 'good' : r.statut === 'refuse' ? 'bad' : 'warn'}`}>{r.statut === 'paye' ? 'Payé' : r.statut === 'refuse' ? 'Refusé' : 'En attente'}</span></td>
                  <td>
                    {r.statut === 'en_attente' && (
                      <form action={gererRetrait} className="adm-row" style={{ gap: 6 }}>
                        <input type="hidden" name="id" value={r.id} />
                        <button className="adm-btn sm" name="statut" value="paye">Marquer payé</button>
                        <button className="adm-btn ghost sm" name="statut" value="refuse">Refuser</button>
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
        {demandes.length === 0 ? (
          <p className="adm-empty">Aucun ambassadeur pour l’instant. Les candidatures des membres arrivent ici ; tu peux aussi en ajouter un directement.</p>
        ) : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Membre</th><th>Date</th><th>Canal</th><th>Paiement</th><th>Gains</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>
              {demandes.map((d) => {
                const p = profils.get(d.user_id);
                return (
                  <tr key={d.user_id}>
                    <td>
                      <Link href={`/admin/membres/${d.user_id}`}><b>{nomDe(d.user_id)}</b></Link>
                      {p && <div className="muted" style={{ fontSize: 12.5 }}>Niveau {p.verification_level}{p.account_status !== 'active' ? ` · ${p.account_status}` : ''}</div>}
                    </td>
                    <td>{dateHeure(d.created_at)}</td>
                    <td>{d.reseau_social || '—'}</td>
                    <td>{d.telephone_momo || '—'}</td>
                    <td>{fcfa(gains.get(d.user_id) ?? 0)}</td>
                    <td><span className={`adm-pill ${PILLE[d.statut] ?? 'warn'}`}>{STATUT_AMBASSADEUR[d.statut] ?? d.statut}</span></td>
                    <td>
                      <form action={gererAmbassadeur} className="adm-row" style={{ gap: 6 }}>
                        <input type="hidden" name="user_id" value={d.user_id} />
                        {d.statut !== 'actif' && <button className="adm-btn sm" name="statut" value="actif">Activer</button>}
                        {d.statut === 'en_attente' && <button className="adm-btn ghost sm" name="statut" value="refuse">Refuser</button>}
                        {d.statut === 'actif' && <button className="adm-btn danger sm" name="statut" value="suspendu">Suspendre</button>}
                        <Link className="adm-btn ghost sm" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href={`/admin/ambassadeurs/ajouter?id=${d.user_id}`}>Modifier</Link>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
