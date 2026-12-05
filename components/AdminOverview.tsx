import Link from 'next/link';
import { MOTIFS_SIGNALEMENT, pays, type Stats } from '@/lib/admin';
import { KIND_LABEL, type Kind } from '@/lib/verification';
import { Anneau, Classement, Courbe, Histogramme, Sparkline, Tendance, Tuile, fmtFcfa, fmtJour, fmtMois, fmtNombre } from '@/components/admin/Charts';

export type InnovationsStats = {
  vocaux: number;
  diaspora: number;
  parrainagesValides: number;
  parrainagesTotal: number;
};

const COULEURS = { prune: '#4A0E2E', pruneClair: '#8A2470', or: '#F7B042', orange: '#E8873A', vert: '#2E9A66', rouge: '#C0392B', gris: '#B9A4AE' };

export default function AdminOverview({ s, innovations, anniversaires, email, lien, periode = 30 }: {
  s: Stats; innovations?: InnovationsStats; anniversaires?: { id: string; prenom: string | null; age: number | null }[]; email?: string | null; lien?: string;
  /** Période de l'entonnoir d'inscription (jours) : 7 ou 30. */
  periode?: 7 | 30;
}) {
  const k = s.kpis;
  const aTraiter = k.verifs + k.signalements;

  // Séries
  const jours = s.inscriptions;
  const total30 = jours.reduce((a, j) => a + j.n, 0);
  const derniers7 = jours.slice(-7).reduce((a, j) => a + j.n, 0);
  const precedents7 = jours.slice(-14, -7).reduce((a, j) => a + j.n, 0);
  const meilleur = jours.reduce((m, j) => (j.n > m.n ? j : m), jours[0] ?? { jour: '', n: 0 });
  const moyenne = Math.round((total30 / Math.max(jours.length, 1)) * 10) / 10;
  const revenus = [...s.revenus_mois].reverse(); // chronologique
  const moisCourant = revenus[revenus.length - 1];
  const moisPrec = revenus[revenus.length - 2];
  const pct = (n: number) => (k.profils ? Math.round((n / k.profils) * 100) : 0);
  const texteMois = `${moisCourant ? fmtMois(moisCourant.mois) : 'ce mois'} vs mois préc.`;

  const statuts = [
    { label: 'Actifs', n: k.actifs, couleur: COULEURS.vert },
    { label: 'En attente', n: k.en_attente, couleur: COULEURS.or },
    { label: 'Suspendus / bannis', n: k.suspendus, couleur: COULEURS.rouge },
  ].filter((x) => x.n > 0);

  const entonnoir = [
    { label: 'Photos vérifiées', sous: 'niveau 1 et plus', n: k.niveau1, couleur: `linear-gradient(90deg,${COULEURS.or},${COULEURS.orange})` },
    { label: 'Selfie vidéo vérifié', sous: 'niveau 2 et plus', n: k.niveau2, couleur: `linear-gradient(90deg,${COULEURS.pruneClair},${COULEURS.prune})` },
    { label: 'Identité vérifiée', sous: 'niveau 3', n: k.niveau3, couleur: `linear-gradient(90deg,${COULEURS.vert},#1F7A4D)` },
  ];

  // Entonnoir d'inscription de la cohorte (7 j / 30 j) : chaque étape est cumulée, « sous » = passage depuis l'étape précédente.
  const coh = s.entonnoir?.[periode === 7 ? 'j7' : 'j30'];
  const etapes = coh ? ([
    ['inscrits', 'Inscrits', `linear-gradient(90deg,${COULEURS.gris},#8A7780)`],
    ['confirmes', 'Email confirmé', `linear-gradient(90deg,#B9A4AE,${COULEURS.pruneClair})`],
    ['telephone', 'Numéro vérifié', `linear-gradient(90deg,${COULEURS.pruneClair},${COULEURS.prune})`],
    ['identite', 'Profil renseigné', `linear-gradient(90deg,${COULEURS.or},${COULEURS.orange})`],
    ['photos', 'Photos envoyées', `linear-gradient(90deg,${COULEURS.orange},#D96B2B)`],
    ['actifs', 'Comptes actifs', `linear-gradient(90deg,${COULEURS.vert},#1F7A4D)`],
  ] as const).map(([cle, label, couleur], i, arr) => {
    const n = coh[cle];
    const prec = i > 0 ? coh[arr[i - 1][0]] : 0;
    return { label, n, couleur, sous: i === 0 ? `créés depuis ${periode} j` : prec ? `${Math.round((n / prec) * 100)} % de l’étape précédente` : '—' };
  }) : [];

  return (
    <>
      <header className="adm-hero">
        <div>
          <p className="adm-sur">Tableau de bord · {new Date().toLocaleDateString('fr-FR', { timeZone: 'Africa/Abidjan', weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>Vue d’ensemble</h1>
          <p className="lede">
            {aTraiter > 0
              ? <>Il y a <b>{k.verifs}</b> vérification(s) et <b>{k.signalements}</b> signalement(s) à traiter.</>
              : 'Rien n’attend une décision pour le moment.'}{' '}
            <span className="muted">Connecté : {email}</span>
          </p>
        </div>
        <div className="adm-hero-actions">
          {k.verifs > 0 && <Link href="/admin/verifications" className="adm-btn">Traiter les vérifications ({k.verifs})</Link>}
          {k.signalements > 0 && <Link href="/admin/signalements" className="adm-btn">Traiter les signalements ({k.signalements})</Link>}
          <Link href="/admin/paiements/export" className="adm-btn ghost">Exporter paiements CSV</Link>
        </div>
      </header>

      {/* Chiffres clés */}
      <section aria-labelledby="h-cles">
        <h2 id="h-cles" className="sr">Chiffres clés</h2>
        <div className="adm-tiles hero">
          <Tuile hero label="Comptes créés" valeur={fmtNombre(k.profils)} sous={`${pct(k.actifs)} % actifs · +${fmtNombre(k.inscrits_7j)} sur 7 j`} href="/admin/membres"
            tendance={<Tendance actuel={derniers7} precedent={precedents7} texte="vs 7 j préc." />}
            spark={<Sparkline id="sp-ins" valeurs={jours.map((j) => j.n)} />} />
          <Tuile hero ton="good" label="Comptes actifs" valeur={fmtNombre(k.actifs)} sous={`${pct(k.actifs)} % des comptes`} href="/admin/membres?statut=active" />
          <Tuile hero label="Revenus encaissés" valeur={fmtFcfa(k.revenus)} sous={`dont ${fmtFcfa(k.revenus_30j)} sur 30 j`} href="/admin/paiements"
            tendance={<Tendance actuel={moisCourant?.xof ?? 0} precedent={moisPrec?.xof} texte={texteMois} />} />
          <Tuile hero label="Abonnés actifs" valeur={fmtNombre(k.abonnes)} sous={k.profils ? `${Math.round((k.abonnes / k.profils) * 100)} % des comptes` : '—'} href="/admin/paiements" />
        </div>
        <div className="adm-tiles" style={{ marginTop: 14 }}>
          <Tuile ton={k.verifs > 0 ? 'warn' : 'neutre'} label="Vérifications à traiter" valeur={fmtNombre(k.verifs)} href="/admin/verifications" />
          <Tuile ton={k.signalements > 0 ? 'bad' : 'neutre'} label="Signalements ouverts" valeur={fmtNombre(k.signalements)} href="/admin/signalements" />
          <Tuile label="Matchs" valeur={fmtNombre(k.matchs)} sous={k.actifs ? `${(k.matchs / k.actifs).toFixed(1).replace('.', ',')} par compte actif` : '—'} />
          <Tuile label="Messages envoyés" valeur={fmtNombre(k.messages)} sous={k.matchs ? `${(k.messages / k.matchs).toFixed(1).replace('.', ',')} par match` : '—'} />
          <Tuile label="Liste d’attente" valeur={fmtNombre(k.liste_attente)} sous="pays pas encore ouverts" href="/admin/attente" />
          {(k.retraits_en_attente ?? 0) > 0 && <Tuile ton="warn" label="Retraits à valider" valeur={fmtNombre(k.retraits_en_attente ?? 0)} sous={`dette membres : ${fmtFcfa(k.solde_membres_xof ?? 0)}`} href="/admin/retraits" />}
          <Tuile label="Cadeaux · 30 j" valeur={fmtNombre(k.cadeaux_30j ?? 0)} sous={`parts plateforme : ${fmtFcfa(k.parts_plateforme_xof ?? 0)}`} href="/admin/cadeaux" />
          <Tuile ton={k.suspendus > 0 ? 'bad' : 'neutre'} label="Suspendus / bannis" valeur={fmtNombre(k.suspendus)} href="/admin/membres?statut=suspended" />
        </div>
      </section>

      {/* Courbe + histogramme */}
      <div className="adm-grid adm-grid-2">
        <section className="adm-card adm-card-lg" aria-labelledby="h-ins">
          <div className="adm-card-head">
            <h2 id="h-ins">Inscriptions · 30 derniers jours</h2>
            <div className="adm-sp" />
            <span className="muted"><b>{fmtNombre(total30)}</b> au total · {fmtNombre(moyenne)}/jour · pic {fmtNombre(meilleur.n)} le {fmtJour(meilleur.jour)}</span>
          </div>
          <Courbe id="ins" points={jours.map((j) => ({ x: j.jour, y: j.n }))} />
        </section>
        <section className="adm-card" aria-labelledby="h-rev">
          <div className="adm-card-head">
            <h2 id="h-rev">Revenus par mois</h2>
            <div className="adm-sp" />
            <span className="muted">{fmtFcfa(k.revenus)} encaissés au total</span>
          </div>
          {revenus.length === 0 ? <p className="adm-empty">Aucun paiement encaissé pour l’instant.</p> : (
            <>
              <Histogramme id="rev" barres={revenus.map((v) => ({ x: v.mois, y: v.xof }))} formatY={(v) => (v >= 1000 ? `${Math.round(v / 1000)} k` : fmtNombre(v))} formatBarre={fmtNombre} formatX={fmtMois} />
              <div className="adm-kpi" style={{ marginTop: 12 }}>
                {revenus.slice(-4).map((v) => <div key={v.mois}><small>{fmtMois(v.mois)}</small><b>{fmtFcfa(v.xof)}</b><span>{v.n} paiement(s)</span></div>)}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Entonnoir d'inscription : mesure l'inscription raccourcie et les relances J+1 / J+3 */}
      <section className="adm-card adm-card-lg" aria-labelledby="h-ento" style={{ marginTop: 16 }}>
        <div className="adm-card-head">
          <h2 id="h-ento">Entonnoir d’inscription</h2>
          <div className="adm-sp" />
          <div className="adm-chips" role="group" aria-label="Période de l’entonnoir">
            <Link href="/admin?periode=7" aria-current={periode === 7}>7 jours</Link>
            <Link href="/admin?periode=30" aria-current={periode === 30}>30 jours</Link>
          </div>
        </div>
        <Classement lignes={coh && coh.inscrits > 0 ? etapes : []} total={coh?.inscrits} vide={coh ? 'Aucune inscription sur la période.' : 'Statistiques indisponibles (migration 0056).'} />
        {coh && <p className="note">Comptes créés depuis {periode} jours, étapes cumulées. Les relances automatiques J+1 puis J+3 s’adressent aux inscrits qui n’ont pas encore confirmé leur email, vérifié leur numéro, renseigné leur profil ou envoyé leurs photos ; rien n’est envoyé aux dossiers en attente de validation.</p>}
      </section>

      {/* Répartitions */}
      <div className="adm-grid adm-grid-3">
        <section className="adm-card" aria-labelledby="h-st">
          <div className="adm-card-head"><h2 id="h-st">Statut des comptes</h2><div className="adm-sp" /><span className="muted">{fmtNombre(k.profils)} comptes</span></div>
          <Anneau segments={statuts.length ? statuts : [{ label: 'Aucun compte', n: 1, couleur: COULEURS.gris }]} centreTitre={fmtNombre(k.profils)} centreSous="comptes" />
        </section>
        <section className="adm-card" aria-labelledby="h-niv">
          <div className="adm-card-head"><h2 id="h-niv">Vérification des profils</h2><div className="adm-sp" /><span className="muted">% des comptes</span></div>
          <Classement lignes={entonnoir} total={Math.max(k.profils, 1)} />
          <p className="note">Chaque niveau inclut les précédents : le niveau 3 (identité) est requis pour devenir ambassadeur.</p>
        </section>
        <section className="adm-card" aria-labelledby="h-anniv">
          <div className="adm-card-head"><h2 id="h-anniv">Anniversaires aujourd’hui</h2><div className="adm-sp" /><span className="muted">🎂 {fmtNombre((anniversaires ?? []).length)}</span></div>
          {!(anniversaires ?? []).length ? <p className="adm-empty">Aucun anniversaire aujourd’hui.</p> : (
            <>
              <ul className="adm-classement">
                {(anniversaires ?? []).slice(0, 8).map((m) => (
                  <li key={m.id}>
                    <span className="adm-cl-l"><Link href={`/admin/membres/${m.id}`}>{m.prenom ?? '—'}</Link></span>
                    <span className="adm-cl-bar" aria-hidden="true"><i style={{ width: '100%', background: 'linear-gradient(90deg,#F7B042,#E8873A)' }} /></span>
                    <span className="adm-cl-v"><b>{m.age ?? '—'}{m.age === 1 ? ' an' : ' ans'}</b></span>
                  </li>
                ))}
              </ul>
              <p className="note">Vœux + Boost de 2 h envoyés à 9 h ; leurs matchs prévenus à 10 h. Pastille « 🎂 » affichée sur leurs profils jusqu’à minuit.</p>
            </>
          )}
        </section>
        <section className="adm-card" aria-labelledby="h-sig">
          <div className="adm-card-head"><h2 id="h-sig">Signalements ouverts</h2><div className="adm-sp" /><span className="muted">{fmtNombre(k.signalements)}</span></div>
          <Classement lignes={s.signalements.map((v) => ({ label: MOTIFS_SIGNALEMENT[v.reason] ?? v.reason, n: v.n, couleur: `linear-gradient(90deg,#D9534F,${COULEURS.rouge})` }))} vide="Aucun signalement ouvert." />
          <p className="note"><Link href="/admin/signalements">Traiter les signalements</Link></p>
        </section>
      </div>

      {/* Files d'attente */}
      <div className="adm-grid adm-grid-2">
        <section className="adm-card" aria-labelledby="h-ver">
          <div className="adm-card-head"><h2 id="h-ver">Vérifications en attente</h2><div className="adm-sp" /><Link href="/admin/verifications" className="adm-btn sm ghost">Ouvrir la file</Link></div>
          {s.verifs.length === 0 ? <p className="adm-empty">Aucune demande en attente.</p> : (
            <div className="adm-table-wrap"><table>
              <thead><tr><th>Type</th><th className="num">Demandes</th><th className="num">Attente max</th></tr></thead>
              <tbody>{s.verifs.map((v) => <tr key={v.kind}><td>{KIND_LABEL[v.kind as Kind] ?? v.kind}</td><td className="num"><b>{fmtNombre(v.n)}</b></td><td className="num">{v.heures < 1 ? '< 1 h' : v.heures < 48 ? `${fmtNombre(v.heures)} h` : `${Math.floor(v.heures / 24)} j`}</td></tr>)}</tbody>
            </table></div>
          )}
        </section>
        <section className="adm-card" aria-labelledby="h-innov">
          <div className="adm-card-head"><h2 id="h-innov">Adoption des innovations</h2></div>
          {innovations ? (
            <div className="adm-minis">
              <div><small>Intros vocales</small><b>{fmtNombre(innovations.vocaux)}</b><span>{pct(innovations.vocaux)} % des comptes</span></div>
              <div><small>Diaspora / séjour</small><b>{fmtNombre(innovations.diaspora)}</b><span>{pct(innovations.diaspora)} % des comptes</span></div>
              <div><small>Parrainages validés</small><b>{fmtNombre(innovations.parrainagesValides)}</b><span>sur {fmtNombre(innovations.parrainagesTotal)}</span></div>
            </div>
          ) : <p className="adm-empty">Statistiques indisponibles.</p>}
          <h3 style={{ marginTop: 16 }}>Filleuls parrainés</h3>
          {innovations && innovations.parrainagesTotal > 0 ? (
            <div className="adm-bar" aria-hidden="true"><i style={{ width: `${Math.round((innovations.parrainagesValides / innovations.parrainagesTotal) * 100)}%` }} /></div>
          ) : <p className="adm-empty">Aucun parrainage enregistré.</p>}
        </section>
      </div>

      {/* Pays */}
      <div className="adm-grid adm-grid-2">
        <section className="adm-card" aria-labelledby="h-pays">
          <div className="adm-card-head"><h2 id="h-pays">Membres par pays</h2><div className="adm-sp" /><span className="muted">10 premiers</span></div>
          <Classement lignes={s.pays.map((v) => ({ label: pays(v.country), n: v.n, couleur: `linear-gradient(90deg,${COULEURS.pruneClair},${COULEURS.prune})` }))} total={s.pays.reduce((a, v) => a + v.n, 0)} vide="Aucun pays enregistré." />
        </section>
        <section className="adm-card" aria-labelledby="h-att">
          <div className="adm-card-head"><h2 id="h-att">Liste d’attente par pays</h2><div className="adm-sp" /><Link href="/admin/attente" className="muted">Gérer</Link></div>
          <Classement lignes={s.attente_pays.map((v) => ({ label: pays(v.country), n: v.n, couleur: `linear-gradient(90deg,${COULEURS.or},${COULEURS.orange})` }))} total={s.attente_pays.reduce((a, v) => a + v.n, 0)} vide="Personne en liste d’attente." />
        </section>
      </div>

      {lien ? <p className="note"><a href={lien} target="_blank" rel="noopener noreferrer">Ouvrir aussi le tableau de bord dans Claude</a></p> : null}
      <p className="note">Aucun email ni numéro de téléphone n’apparaît sur cette page, seulement des totaux.</p>
    </>
  );
}
