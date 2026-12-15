import { commissionEstimee, dateHeure, fcfa, netEstime, nombre, requireAdmin, STATUT_PAIEMENT, TAUX_COMMISSION, type Stats } from '@/lib/admin';
import { supabaseAdmin } from '@/lib/supabase/admin';

type Paiement = { id: string; prenom: string | null; plan: string; montant_xof: number; statut: string; cree_le: string; paye_le: string | null };
type Recharge = { id: string; user_id: string; montant_xof: number; statut: string; cree_le: string; paye_le: string | null };
type Cadeau = { id: string; de_id: string; pour_id: string; prix_xof: number; part_plateforme_xof: number; net_destinataire_xof: number; cree_le: string; rembourse_le: string | null };
type Mouvement = { id: string; user_id: string; type: string; montant_xof: number; solde_apres_xof: number; libelle: string | null; cree_le: string };

const STATUT_RECHARGE: Record<string, string> = { paid: 'Crédité', pending: 'En attente', failed: 'Échouée', cancelled: 'Annulée', expired: 'Expirée', refunded: 'Remboursée' };
const pillStatut = (s: string) => (s === 'paid' ? 'good' : s === 'pending' ? 'warn' : ['failed', 'refunded', 'cancelled', 'expired'].includes(s) ? 'bad' : '');

export default async function Paiements() {
  const { supabase } = await requireAdmin();
  const db = supabaseAdmin(); // lecture complète, réservée à l'admin (vérifié ci-dessus)
  const [{ data: liste }, { data: stats }, { data: plans }, { data: recharges }, { data: cadeaux }, { data: mouvements }] = await Promise.all([
    supabase.rpc('admin_paiements', { p_limite: 100 }),
    supabase.rpc('admin_stats'),
    supabase.from('plans').select('code, nom, prix_xof, duree_jours, actif').order('prix_xof'),
    db.from('recharges').select('id,user_id,montant_xof,statut,cree_le,paye_le').order('cree_le', { ascending: false }).limit(100),
    db.from('cadeaux').select('id,de_id,pour_id,prix_xof,part_plateforme_xof,net_destinataire_xof,cree_le,rembourse_le').order('cree_le', { ascending: false }).limit(100),
    db.from('portefeuille_mouvements').select('id,user_id,type,montant_xof,solde_apres_xof,libelle,cree_le').order('cree_le', { ascending: false }).limit(100),
  ]);
  const s = stats as Stats | null;
  const paiements = (liste ?? []) as Paiement[];
  const lesRecharges = (recharges ?? []) as Recharge[];
  const lesCadeaux = (cadeaux ?? []) as Cadeau[];
  const lesMouvements = (mouvements ?? []) as Mouvement[];

  // Prénoms seulement (jamais email ni téléphone), pour toutes les listes.
  const ids = [...new Set([
    ...lesRecharges.map((r) => r.user_id),
    ...lesCadeaux.flatMap((c) => [c.de_id, c.pour_id]),
    ...lesMouvements.map((m) => m.user_id),
  ].filter(Boolean))];
  const { data: profils } = ids.length ? await db.from('profiles').select('id,prenom').in('id', ids) : { data: [] };
  const prenom = new Map((profils ?? []).map((p) => [p.id as string, p.prenom as string | null]));
  const nomDe = (id: string) => prenom.get(id) ?? '—';

  return (
    <>
      <header>
        <div className="adm-row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1>Paiements et abonnements</h1>
            <p className="lede">Tout ce qui passe par les paiements : abonnements, recharges du portefeuille, cadeaux et mouvements. Seul le prénom du membre est affiché, jamais son email ni son numéro.</p>
          </div>
          <div className="adm-sp" />
          <a href="/admin/paiements/export" className="adm-btn ghost">Exporter CSV</a>
        </div>
      </header>

      <div className="adm-tiles">
        <div className="adm-tile good"><b>{nombre(s?.kpis.revenus)}</b><span>Encaissé : abonnements + recharges (FCFA)</span></div>
        <div className="adm-tile"><b>{nombre(commissionEstimee(s?.kpis.revenus, s?.kpis.paiements_nb))}</b><span>Frais estimés (opérateur + 1 % + 100 FCFA par transaction, Wave par défaut)</span></div>
        <div className="adm-tile good"><b>{nombre(netEstime(s?.kpis.revenus, s?.kpis.paiements_nb))}</b><span>Net reçu estimé (FCFA)</span></div>
        <div className="adm-tile"><b>{nombre(netEstime(s?.kpis.revenus_30j, s?.kpis.paiements_nb_30j))}</b><span>Net estimé des 30 derniers jours (FCFA)</span></div>
        <div className="adm-tile"><b>{nombre(s?.kpis.abonnes)}</b><span>Abonnés actifs</span></div>
      </div>
      <div className="adm-tiles">
        <div className="adm-tile"><b>{nombre(s?.kpis.recharges_30j)}</b><span>Recharges du portefeuille encaissées, 30 jours (FCFA)</span></div>
        <div className="adm-tile"><b>{nombre(s?.kpis.parts_plateforme_xof)}</b><span>Part plateforme sur les cadeaux (FCFA)</span></div>
        <div className="adm-tile"><b>{nombre(s?.kpis.cadeaux_30j)}</b><span>Cadeaux envoyés, 30 jours</span></div>
        <div className="adm-tile"><b>{nombre(s?.kpis.solde_membres_xof)}</b><span>Solde des portefeuilles membres (FCFA)</span></div>
        <div className="adm-tile"><b>{nombre(s?.kpis.retraits_en_attente)}</b><span>Retraits en attente</span></div>
      </div>

      <div className="adm-grid">
        <section className="adm-card" aria-labelledby="h-plans">
          <h2 id="h-plans">Formules proposées</h2>
          {(plans ?? []).length === 0 ? <p className="adm-empty">Aucune formule.</p> : (
            <div className="adm-table-wrap"><table>
              <thead><tr><th>Formule</th><th className="num">Prix</th><th className="num">Durée</th><th>Statut</th></tr></thead>
              <tbody>{(plans ?? []).map((p) => (
                <tr key={p.code}><td>{p.nom}</td><td className="num">{fcfa(p.prix_xof)} / mois</td><td className="num">{p.duree_jours} j</td><td><span className={`adm-pill ${p.actif ? 'good' : ''}`}>{p.actif ? 'En vente' : 'Désactivée'}</span></td></tr>
              ))}</tbody>
            </table></div>
          )}
          <p className="note">Pour modifier les prix, les remises et les codes promo : onglet « Offres et promos ».</p>
        </section>

        <section className="adm-card" aria-labelledby="h-mois">
          <h2 id="h-mois">Revenus par mois</h2>
          {!s || s.revenus_mois.length === 0 ? <p className="adm-empty">Aucun encaissement (abonnement ou recharge) pour l’instant.</p> : (
            <div className="adm-table-wrap"><table>
              <thead><tr><th>Mois</th><th className="num">Transactions</th><th className="num">Brut</th><th className="num">Net estimé</th></tr></thead>
              <tbody>{s.revenus_mois.map((v) => <tr key={v.mois}><td>{v.mois}</td><td className="num">{nombre(v.n)}</td><td className="num">{fcfa(v.xof)}</td><td className="num">{fcfa(netEstime(v.xof, v.n))}</td></tr>)}</tbody>
            </table></div>
          )}
        </section>
      </div>

      <section className="adm-card" aria-labelledby="h-liste">
        <h2 id="h-liste">Derniers abonnements</h2>
        {paiements.length === 0 ? <p className="adm-empty">Aucun paiement pour l’instant.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Date</th><th>Membre</th><th>Formule</th><th className="num">Montant</th><th className="num">Net estimé</th><th>Statut</th></tr></thead>
            <tbody>{paiements.map((p) => (
              <tr key={p.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{dateHeure(p.paye_le ?? p.cree_le)}</td>
                <td>{p.prenom ?? '—'}</td>
                <td>{p.plan}</td>
                <td className="num">{fcfa(p.montant_xof)}</td>
                <td className="num">{p.statut === 'paid' ? fcfa(netEstime(p.montant_xof)) : '—'}</td>
                <td><span className={`adm-pill ${p.statut === 'paid' ? 'good' : p.statut === 'pending' ? 'warn' : p.statut === 'failed' || p.statut === 'refunded' ? 'bad' : ''}`}>{STATUT_PAIEMENT[p.statut] ?? p.statut}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      <section className="adm-card" aria-labelledby="h-recharges">
        <h2 id="h-recharges">Recharges du portefeuille</h2>
        {lesRecharges.length === 0 ? <p className="adm-empty">Aucune recharge pour l’instant.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Date</th><th>Membre</th><th className="num">Montant</th><th>Statut</th></tr></thead>
            <tbody>{lesRecharges.map((r) => (
              <tr key={r.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{dateHeure(r.paye_le ?? r.cree_le)}</td>
                <td>{nomDe(r.user_id)}</td>
                <td className="num">{fcfa(r.montant_xof)}</td>
                <td><span className={`adm-pill ${pillStatut(r.statut)}`}>{STATUT_RECHARGE[r.statut] ?? r.statut}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      <section className="adm-card" aria-labelledby="h-cadeaux">
        <h2 id="h-cadeaux">Cadeaux envoyés</h2>
        {lesCadeaux.length === 0 ? <p className="adm-empty">Aucun cadeau pour l’instant.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Date</th><th>De</th><th>Pour</th><th className="num">Prix</th><th className="num">Part plateforme</th><th className="num">Net destinataire</th><th>Statut</th></tr></thead>
            <tbody>{lesCadeaux.map((c) => (
              <tr key={c.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{dateHeure(c.cree_le)}</td>
                <td>{nomDe(c.de_id)}</td>
                <td>{nomDe(c.pour_id)}</td>
                <td className="num">{fcfa(c.prix_xof)}</td>
                <td className="num">{fcfa(c.part_plateforme_xof)}</td>
                <td className="num">{fcfa(c.net_destinataire_xof)}</td>
                <td><span className={`adm-pill ${c.rembourse_le ? 'bad' : 'good'}`}>{c.rembourse_le ? 'Remboursé' : 'Envoyé'}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      <section className="adm-card" aria-labelledby="h-mouv">
        <h2 id="h-mouv">Mouvements du portefeuille</h2>
        {lesMouvements.length === 0 ? <p className="adm-empty">Aucun mouvement pour l’instant.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Date</th><th>Membre</th><th>Type</th><th>Libellé</th><th className="num">Montant</th><th className="num">Solde après</th></tr></thead>
            <tbody>{lesMouvements.map((m) => (
              <tr key={m.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{dateHeure(m.cree_le)}</td>
                <td>{nomDe(m.user_id)}</td>
                <td>{m.type}</td>
                <td>{m.libelle ?? '—'}</td>
                <td className="num">{fcfa(m.montant_xof)}</td>
                <td className="num">{fcfa(m.solde_apres_xof)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
