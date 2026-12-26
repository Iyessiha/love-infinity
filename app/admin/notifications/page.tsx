import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { dateHeure, nombre, requireAdmin } from '@/lib/admin';
import { envoyerOpportunites, OPPORTUNITES } from '@/lib/opportunites';
import { INTERRUPTEURS, interrupteurs, type Interrupteur } from '@/lib/reactivation';
import { LIKE_RECU, REACTIVATIONS, VOEUX } from '@/lib/reactivationTextes';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const LIBELLES: Record<string, string> = {
  profil: 'Profil (3 photos + bio)', like: 'Premier like', story: 'Story ou post sur le Fil', recharge: 'Première recharge',
  cadeau: 'Premier cadeau', ambassadeur: 'Programme ambassadeur', parrainage: 'Parrainage', certifie: 'Certification', abo: 'Abonnement',
};

/** Déclenche immédiatement l'envoi pour tous les membres qui ont une opportunité à recevoir (mêmes règles que le cron quotidien). */
async function envoyerMaintenant() {
  'use server';
  await requireAdmin();
  const r = await envoyerOpportunites(supabaseAdmin(), 5000);
  revalidatePath('/admin/notifications');
  redirect(`/admin/notifications?m=ok&n=${r.total}`);
}

/** Allume ou éteint une notification de réactivation. */
async function basculer(fd: FormData) {
  'use server';
  await requireAdmin();
  const cle = String(fd.get('cle')) as Interrupteur;
  if (!INTERRUPTEURS.includes(cle)) return;
  const { error } = await supabaseAdmin().from('parametres').update({ valeur: fd.get('allumer') === '1' ? 1 : 0, modifie_le: new Date().toISOString() }).eq('cle', `reactivation_${cle}`);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/notifications');
}

const LIGNES: { cle: Interrupteur; nom: string; quand: string; texte: string }[] = [
  { cle: 'reveillon', nom: 'Vœux du 31 décembre', quand: '31 décembre 2026, 18 h', texte: VOEUX.reveillon.fr.push },
  { cle: 'voeux', nom: 'Vœux du 1er janvier', quand: '1er janvier 2027, 12 h (remplace « Nouvel An », qui doit rester activée)', texte: VOEUX.nouvel_an.fr.push },
  ...(Object.entries(REACTIVATIONS) as [keyof typeof REACTIVATIONS, (typeof REACTIVATIONS)[keyof typeof REACTIVATIONS]][]).map(([cle, r]) => ({ cle, nom: r.nom, quand: r.quand, texte: r.fr.join(' ') })),
  { cle: 'like', nom: 'Un profil t’a remarqué', quand: 'à chaque like reçu', texte: LIKE_RECU.fr },
  { cle: 'emails', nom: 'Email de secours', quand: 'si aucun téléphone n’est atteint', texte: 'Vœux, Nouvel An, un mois d’absence et Saint-Valentin partent aussi par email.' },
];

export default async function NotificationsAdmin({ searchParams }: { searchParams: Promise<{ m?: string; n?: string }> }) {
  const { m, n } = await searchParams;
  await requireAdmin();
  const db = supabaseAdmin();
  const [{ data: cands }, { data: journal }, { data: septJours }] = await Promise.all([
    db.rpc('opportunites_candidates', { p_limite: 5000 }),
    db.from('notif_envoyees').select('user_id, cle, created_at').like('cle', 'opp:%').order('created_at', { ascending: false }).limit(20),
    db.from('notif_envoyees').select('cle, created_at').like('cle', 'opp:%').gte('created_at', new Date(Date.now() - 7 * 864e5).toISOString()),
  ]);
  const actif = await interrupteurs(db);
  const typeDe = (cle: string) => cle.split(':')[1] ?? cle;
  const candidats = (cands ?? []) as { user_id: string; type: string }[];
  const parType: Record<string, number> = {};
  for (const c of candidats) parType[c.type] = (parType[c.type] ?? 0) + 1;
  const parJour: Record<string, number> = {};
  for (const l of (septJours ?? []) as { cle: string; created_at: string }[]) {
    const j = new Date(l.created_at).toLocaleDateString('fr-FR', { timeZone: 'Africa/Abidjan', day: '2-digit', month: '2-digit' });
    parJour[j] = (parJour[j] ?? 0) + 1;
  }
  const journalListe = (journal ?? []) as { user_id: string; cle: string; created_at: string }[];
  const ids = [...new Set(journalListe.map((l) => l.user_id))];
  const { data: profils } = ids.length ? await db.from('profiles').select('id, prenom').in('id', ids) : { data: [] };
  const prenomDe = (id: string) => ((profils ?? []) as { id: string; prenom: string | null }[]).find((p) => p.id === id)?.prenom ?? '—';
  const totalSeptJours = Object.values(parJour).reduce((a, b) => a + b, 0);

  return (
    <>
      <header>
        <h1>Notifications d’opportunités</h1>
        <p className="lede">
          Chaque membre reçoit, au plus une fois par jour, la première action qu’il n’a jamais faite (profil, premier like, Fil, recharge, premier cadeau,
          ambassadeur, parrainage, certification, abonnement) : push sur le téléphone + entrée dans la cloche. Jamais deux fois la même opportunité.
          Le cron envoie automatiquement chaque jour à 10 h (heure d’Abidjan) ; le bouton ci-dessous envoie <b>maintenant</b> à tous les membres qui ont
          une opportunité à recevoir — membres actifs créés depuis plus d’une heure, donc aussi les nouveaux arrivants.
        </p>
      </header>
      {m === 'ok' && <div className="adm-ok" role="status">{nombre(n)} notification(s) envoyée(s) maintenant.</div>}

      <div className="adm-kpi">
        <div><small>À recevoir maintenant</small><b>{nombre(candidats.length)}</b></div>
        <div><small>Envoyées sur 7 jours</small><b>{nombre(totalSeptJours)}</b></div>
        <div><small>Types en attente</small><b>{nombre(Object.keys(parType).length)}</b></div>
      </div>

      <section className="adm-card" aria-labelledby="h-react">
        <div className="adm-card-head"><h2 id="h-react">Réactivation</h2><span className="adm-sp" /><span className="muted">Heure d’Abidjan. Au plus une relance par membre et par jour.</span></div>
        <div className="adm-table-wrap">
          <table>
            <thead><tr><th>Notification</th><th>Quand</th><th>Texte</th><th>État</th><th></th></tr></thead>
            <tbody>
              {LIGNES.map((l) => (
                <tr key={l.cle}>
                  <td>{l.nom}</td><td>{l.quand}</td><td className="muted">{l.texte}</td><td>{actif[l.cle] ? 'Activée' : 'Éteinte'}</td>
                  <td><form action={basculer}><input type="hidden" name="cle" value={l.cle} /><input type="hidden" name="allumer" value={actif[l.cle] ? '0' : '1'} />
                    <button type="submit" className="adm-btn sm ghost" aria-label={`${actif[l.cle] ? 'Éteindre' : 'Activer'} : ${l.nom}`}>{actif[l.cle] ? 'Éteindre' : 'Activer'}</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="adm-card" aria-labelledby="h-envoi">
        <div className="adm-card-head">
          <h2 id="h-envoi">Envoi immédiat</h2>
          <span className="adm-sp" />
          <span className="muted">Mêmes règles que le cron : jamais deux fois la même, une par membre et par 24 h.</span>
        </div>
        {candidats.length === 0
          ? <p className="muted">Aucun membre n’a d’opportunité à recevoir en ce moment : tout le monde a déjà reçu la sienne aujourd’hui, ou n’a plus rien à découvrir.</p>
          : (
            <form action={envoyerMaintenant} className="adm-row">
              <button type="submit" className="adm-btn">Envoyer maintenant à {nombre(candidats.length)} membre(s)</button>
            </form>
          )}
        <div className="adm-table-wrap">
          <table>
            <thead><tr><th>Opportunité</th><th>Membres concernés</th><th>Page</th></tr></thead>
            <tbody>
              {Object.entries(parType).sort((a, b) => b[1] - a[1]).map(([type, n2]) => (
                <tr key={type}><td>{LIBELLES[type] ?? type}</td><td>{nombre(n2)}</td><td className="muted">{OPPORTUNITES[type]?.url ?? ''}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="adm-card" aria-labelledby="h-journal">
        <div className="adm-card-head"><h2 id="h-journal">Journal</h2><span className="adm-sp" /><span className="muted">7 derniers jours, par jour</span></div>
        <div className="adm-kpi">
          {Object.entries(parJour).length === 0 && <div><small>Aucun envoi</small><b>0</b></div>}
          {Object.entries(parJour).sort().map(([j, n2]) => <div key={j}><small>{j}</small><b>{nombre(n2)}</b></div>)}
        </div>
        <div className="adm-table-wrap">
          <table>
            <thead><tr><th>Quand</th><th>Membre</th><th>Opportunité</th></tr></thead>
            <tbody>
              {journalListe.map((l) => (
                <tr key={l.cle}><td>{dateHeure(l.created_at)}</td><td>{prenomDe(l.user_id)}</td><td>{LIBELLES[typeDe(l.cle)] ?? typeDe(l.cle)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
