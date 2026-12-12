import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { dateHeure, dateCourte, fcfa, nombre, requireAdmin } from '@/lib/admin';
import { nomMethode } from '@/lib/cadeaux';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

const MESSAGES: Record<string, string> = {
  valide: 'Retrait validé : les fonds étaient déjà débités du solde du membre.',
  refuse: 'Retrait refusé : le montant a été recrédité sur le portefeuille du membre.',
  motif: 'Un motif est obligatoire pour refuser un retrait.',
  erreur: 'Action impossible (déjà traité ou erreur). Recharge la page.',
  rembourse: 'Remboursement noté.',
};

/** Valide (fonds déjà débités à la demande) ou refuse (recrédite le membre). La règle métier est dans decider_retrait(). */
async function decider(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id'));
  const valide = formData.get('action') === 'valider';
  const motif = valide ? null : String(formData.get('motif') ?? '').trim();
  if (!valide && !motif) redirect(`/admin/retraits?m=motif&id=${id}`);
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc('decider_retrait', { p_id: id, p_valide: valide, p_motif: motif });
  if (error || data !== 'ok') redirect('/admin/retraits?m=erreur');
  revalidatePath('/admin', 'layout');
  redirect(`/admin/retraits?m=${valide ? 'valide' : 'refuse'}`);
}

/** Le membre a été remboursé (hors application) : on note la date pour ne pas le payer deux fois. */
async function marquerRembourse(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id'));
  const { error } = await supabaseAdmin().from('comptes_supprimes').update({ rembourse_le: new Date().toISOString() }).eq('user_id', id).is('rembourse_le', null);
  if (error) redirect('/admin/retraits?m=erreur');
  revalidatePath('/admin/retraits');
  redirect('/admin/retraits?m=rembourse');
}

type CompteSupprime = { user_id: string; telephone: string | null; email: string | null; solde_xof: number; gains_xof: number; en_attente_xof: number; rembourse_le: string | null; cree_le: string };

type Retrait = { id: string; user_id: string; montant_xof: number; methode: string; coordonnees: string; statut: 'en_attente' | 'valide' | 'refuse'; echeance_le: string; traite_le: string | null; motif_refus: string | null; cree_le: string };

export default async function RetraitsAdmin({ searchParams }: { searchParams: Promise<{ m?: string; id?: string }> }) {
  const { m, id } = await searchParams;
  await requireAdmin();
  const supabase = await supabaseServer();
  const [{ data: enAttente }, { data: traites }, { data: supprimes }] = await Promise.all([
    supabase.from('retraits').select('*').eq('statut', 'en_attente').order('cree_le'),
    supabase.from('retraits').select('*').neq('statut', 'en_attente').order('traite_le', { ascending: false, nullsFirst: true }).limit(40),
    // Comptes supprimés avec un solde (crédits, gains, retrait en cours) : à rembourser sur demande du membre.
    supabaseAdmin().from('comptes_supprimes').select('*').order('cree_le', { ascending: false }).limit(60),
  ]);
  const liste = [...(enAttente ?? []), ...(traites ?? [])] as Retrait[];
  const ids = [...new Set(liste.map((r) => r.user_id))];
  const { data: profils } = ids.length ? await supabase.from('profiles').select('id,prenom,email,phone_e164').in('id', ids) : { data: [] as { id: string; prenom: string | null; email: string | null; phone_e164: string | null }[] };
  const nom = new Map((profils ?? []).map((p) => [p.id, p]));
  const total = (rs: Retrait[] | null) => (rs ?? []).reduce((s, r) => s + r.montant_xof, 0);
  const enRetard = (r: Retrait) => new Date(r.echeance_le).getTime() < Date.now();

  return (
    <>
      <header>
        <h1>Retraits ({nombre((enAttente ?? []).length)} en attente)</h1>
        <p className="lede">
          Les fonds sont débités du solde à la demande ; l’attente « en attente de retrait » n’est soldée qu’à ta décision.
          Valide après avoir effectué le versement ({fcfa(total(enAttente))} à verser), ou refuse avec un motif : le membre est recrédité.
        </p>
      </header>
      {m && MESSAGES[m] && <div className={m === 'erreur' || m === 'motif' ? 'adm-alert' : 'adm-ok'} role="status">{MESSAGES[m]}</div>}

      {(enAttente ?? []).length === 0 && <div className="adm-card"><p className="adm-empty">Aucun retrait en attente.</p></div>}
      {(enAttente ?? []).map((r) => {
        const p = nom.get(r.user_id);
        return (
          <section key={r.id} className="adm-card adm-fiche" aria-label={`Retrait de ${fcfa(r.montant_xof)}`}>
            <div className="adm-row">
              <b>{fcfa(r.montant_xof)}</b>
              <span className="adm-pill">{nomMethode(r.methode)}</span>
              <span className={`adm-pill ${enRetard(r) ? 'bad' : 'warn'}`}>{enRetard(r) ? 'Échu' : `Échéance ${dateCourte(r.echeance_le)}`}</span>
              <div className="adm-sp" />
              <span className="muted">Demandé le {dateHeure(r.cree_le)}</span>
            </div>
            <div>Membre : <Link href={`/admin/membres/${r.user_id}`}><b>{p?.prenom ?? 'Membre'}</b></Link>{p?.email ? <span className="muted"> · {p.email}</span> : null}{p?.phone_e164 ? <span className="muted"> · {p.phone_e164}</span> : null}</div>
            <div>Coordonnées de versement : <code style={{ font: '700 15px/1.4 ui-monospace,Menlo,monospace', background: '#FBF6EE', padding: '2px 8px', borderRadius: 6 }}>{r.coordonnees}</code></div>
            <form action={decider} className="adm-row" style={{ flexWrap: 'wrap' }}>
              <input type="hidden" name="id" value={r.id} />
              <button className="adm-btn" name="action" value="valider">Marquer comme versé</button>
              <input name="motif" placeholder="Motif du refus (obligatoire)" maxLength={200} required={m === 'motif' && id === r.id}
                style={{ flex: '1 1 220px', height: 40, border: '1px solid #E6D6CC', borderRadius: 10, padding: '0 12px', font: '600 14px Nunito,sans-serif' }} />
              <button className="adm-btn danger" name="action" value="refuser">Refuser et recréditer</button>
            </form>
          </section>
        );
      })}

      {(traites ?? []).length > 0 && (
        <section className="adm-card" style={{ marginTop: 18 }}>
          <div className="adm-card-head"><h2 style={{ margin: 0, fontSize: 18 }}>Retraits traités</h2><div className="adm-sp" /><span className="muted">{nombre((traites ?? []).length)} derniers</span></div>
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Membre</th><th className="num">Montant</th><th>Méthode</th><th>Statut</th><th>Traité le</th><th>Motif</th></tr></thead>
            <tbody>{(traites ?? []).map((r) => (
              <tr key={r.id}>
                <td><Link href={`/admin/membres/${r.user_id}`}>{nom.get(r.user_id)?.prenom ?? 'Membre'}</Link></td>
                <td className="num">{fcfa(r.montant_xof)}</td>
                <td>{nomMethode(r.methode)}</td>
                <td><span className={`adm-pill ${r.statut === 'valide' ? 'good' : 'bad'}`}>{r.statut === 'valide' ? 'Versé' : 'Refusé'}</span></td>
                <td>{dateHeure(r.traite_le)}</td>
                <td className="muted">{r.motif_refus ?? '—'}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </section>
      )}

      <section className="adm-card" style={{ marginTop: 18 }}>
        <div className="adm-card-head"><h2 style={{ margin: 0, fontSize: 18 }}>Comptes supprimés avec un solde</h2><div className="adm-sp" /><span className="muted">remboursement sur demande, 30 jours</span></div>
        {(supprimes ?? []).length === 0
          ? <p className="adm-empty">Aucun compte supprimé avec un solde.</p>
          : (
            <div className="adm-table-wrap"><table>
              <thead><tr><th>Supprimé le</th><th>Contact</th><th className="num">Crédits</th><th className="num">Gains</th><th className="num">Retrait en cours</th><th>Remboursé</th><th /></tr></thead>
              <tbody>{(supprimes ?? []).map((c) => (
                <tr key={c.user_id} className={c.rembourse_le ? 'muted' : undefined}>
                  <td>{dateCourte(c.cree_le)}</td>
                  <td>{c.telephone ?? '—'}{c.telephone && c.email ? ' · ' : ''}{c.email ?? ''}</td>
                  <td className="num">{fcfa(c.solde_xof)}</td>
                  <td className="num">{fcfa(c.gains_xof)}</td>
                  <td className="num">{c.en_attente_xof > 0 ? fcfa(c.en_attente_xof) : '—'}</td>
                  <td>{c.rembourse_le ? dateHeure(c.rembourse_le) : <span className="adm-pill">À rembourser</span>}</td>
                  <td>{!c.rembourse_le && (
                    <form action={marquerRembourse}><input type="hidden" name="id" value={c.user_id} /><button className="adm-btn" type="submit">Marquer remboursé</button></form>
                  )}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        <p className="muted" style={{ fontSize: 13, margin: '10px 0 0' }}>
          Le membre écrit à {SITE.contact} ; vérifie le numéro ou l'email, rembourse par Mobile Money (ou USDT), puis marque la ligne. Registre conservé 13 mois.
        </p>
      </section>
    </>
  );
}
