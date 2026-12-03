import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { age, dateCourte, fcfa, pays, requireAdmin, STATUT_COMPTE } from '@/lib/admin';
import { CODES_PAYS, listePays } from '@/lib/pays';
import { AUDIENCES, CEDEAO, PAIEMENTS_CEDEAO, PAIEMENTS_INTL, PLATEFORMES, scinder, STATUT_AMBASSADEUR } from '@/lib/ambassadeur';
import { NIVEAU_LABEL } from '@/lib/verification';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Membre = { id: string; prenom: string | null; nom: string | null; birth_date?: string | null; ville: string | null; phone_country: string | null; verification_level: number; account_status: string };

const MESSAGES: Record<string, string> = {
  incomplet: 'Indique au moins le lien / @pseudo du membre et son compte de paiement (numéro Mobile Money ou wallet USDT).',
  invalide: 'Membre introuvable.',
};

/** Crée ou met à jour la fiche ambassadeur d'un membre, à l'initiative de l'admin (sans candidature du membre). */
async function ajouter(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const statut = String(formData.get('statut')) === 'en_attente' ? 'en_attente' : 'actif';
  const codePays = String(formData.get('pays') ?? 'CI').trim().toUpperCase().slice(0, 2);
  const plateforme = String(formData.get('plateforme') ?? '').trim().slice(0, 40);
  const reseau = String(formData.get('reseau') ?? '').trim().slice(0, 120);
  const audience = String(formData.get('audience') ?? '').trim().slice(0, 40);
  const moyen = String(formData.get('moyen_paiement') ?? '').trim().slice(0, 40);
  const tel = String(formData.get('telephone') ?? '').trim().slice(0, 80);
  const motivation = String(formData.get('motivation') ?? '').trim().slice(0, 200);
  if (!UUID.test(id)) redirect('/admin/ambassadeurs/ajouter?m=invalide');
  if (!reseau || !tel) redirect(`/admin/ambassadeurs/ajouter?id=${id}&m=incomplet`);
  const { error } = await supabaseAdmin().from('ambassadeurs').upsert({
    user_id: id,
    statut,
    pays: codePays || 'CI',
    plateforme,
    reseau_social: plateforme ? `${plateforme} · ${reseau}` : reseau,
    audience,
    moyen_paiement: moyen,
    telephone_momo: moyen ? `${moyen} : ${tel}` : tel,
    motivation,
    valide_le: statut === 'actif' ? new Date().toISOString() : null,
  }, { onConflict: 'user_id' });
  revalidatePath('/admin', 'layout');
  if (error) {
    // Le motif exact (code Postgres / PostgREST) est montré à l'admin : table absente, contrainte, clé de service…
    const detail = `${error.code ?? ''} ${error.message ?? ''}`.trim().slice(0, 220);
    redirect(`/admin/ambassadeurs?m=erreur&d=${encodeURIComponent(detail)}`);
  }
  redirect(`/admin/ambassadeurs?m=${statut === 'actif' ? 'ajoute_actif' : 'ajoute_attente'}`);
}

const champ = (label: string, enfant: ReactNode, indice?: string) => (
  <div style={{ display: 'grid', gap: 6 }}>
    <label className="muted" style={{ fontWeight: 800, fontSize: 13.5 }}>{label}</label>
    {enfant}
    {indice && <span className="muted" style={{ fontSize: 12.5 }}>{indice}</span>}
  </div>
);

export default async function AjouterAmbassadeur({ searchParams }: { searchParams: Promise<{ id?: string; q?: string; m?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const db = supabaseAdmin();
  const id = (sp.id ?? '').trim();
  const q = (sp.q ?? '').trim().replace(/[%,()*]/g, ' ').slice(0, 40);
  const { tete: PAYS_PRIORITAIRES, reste: PAYS_RESTE } = listePays('fr');

  // Membre choisi : récapitulatif + formulaire. Sinon : recherche parmi les membres.
  let membre: Membre | null = null;
  let existant: { statut: string; reseau_social: string; telephone_momo: string; created_at: string; pays: string; audience: string; motivation: string } | null = null;
  let totalGains = 0;
  if (id) {
    if (!UUID.test(id)) notFound();
    const [{ data: p }, { data: a }, { data: g }] = await Promise.all([
      supabase.from('profiles').select('id, prenom, nom, birth_date, ville, phone_country, verification_level, account_status').eq('id', id).maybeSingle(),
      db.from('ambassadeurs').select('statut,reseau_social,telephone_momo,created_at,pays,audience,motivation').eq('user_id', id).maybeSingle(),
      db.from('ambassadeur_gains').select('montant_xof').eq('ambassadeur_id', id),
    ]);
    if (!p) notFound();
    membre = p as Membre;
    existant = a ?? null;
    totalGains = (g ?? []).reduce((s, x) => s + Number(x.montant_xof), 0);
  }
  let resultats: Membre[] = [];
  if (!id && q) {
    const { data } = await supabase.from('profiles').select('id, prenom, nom, ville, phone_country, verification_level, account_status')
      .or(`prenom.ilike.%${q}%,nom.ilike.%${q}%,ville.ilike.%${q}%`).order('created_at', { ascending: false }).limit(12);
    resultats = (data ?? []) as Membre[];
  }

  const nomDe = (m: Membre) => `${m.prenom ?? '—'} ${m.nom ?? ''}`.trim();
  const niveauDe = (m: Membre) => `Niveau ${m.verification_level} · ${NIVEAU_LABEL[m.verification_level] ?? ''}`;
  const [platAvant, reseauAvant] = scinder(existant?.reseau_social, PLATEFORMES);
  const [moyenAvant, telAvant] = scinder(existant?.telephone_momo, [...PAIEMENTS_CEDEAO, ...PAIEMENTS_INTL], ' : ');
  const paysDefaut = existant?.pays ?? (membre && membre.phone_country && CODES_PAYS.includes(membre.phone_country) ? membre.phone_country : 'CI');
  const estCedeao = CEDEAO.has(paysDefaut);

  return (
    <>
      <Link href="/admin/ambassadeurs" className="muted">← Ambassadeurs</Link>
      <header className="adm-row">
        <div>
          <h1>Ajouter un ambassadeur</h1>
          <p className="lede">Inscris directement un membre au programme (partenariat convenu hors application). 50 FCFA par inscription vérifiée + 5 % sur le 1er abonnement, retrait dès 2 500 FCFA.</p>
        </div>
      </header>
      {sp.m && MESSAGES[sp.m] && <div className="adm-alert" role="alert">{MESSAGES[sp.m]}</div>}

      {membre ? (
        <div className="adm-grid">
          <section className="adm-card" aria-label="Membre">
            <h2>Membre</h2>
            <p><b>{nomDe(membre)}</b> <span className={`adm-pill ${membre.account_status === 'active' ? 'good' : membre.account_status === 'pending' ? 'warn' : 'bad'}`}>{STATUT_COMPTE[membre.account_status] ?? membre.account_status}</span></p>
            <p className="muted">{membre.birth_date ? `${age(membre.birth_date) ?? '—'} ans · ` : ''}{membre.ville ?? '—'} · {pays(membre.phone_country)} · {niveauDe(membre)}</p>
            {membre.verification_level < 3 && (
              <p className="muted">Niveau inférieur à 3 : le membre n’aurait pas pu candidater seul. Ses gains seront comptés dès l’activation ; il lui reste à compléter ses vérifications pour un profil affiché « vérifié ».</p>
            )}
            <Link className="adm-btn ghost sm" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href={`/admin/membres/${membre.id}`}>Ouvrir sa fiche membre</Link>
            {' '}
            <Link className="adm-btn ghost sm" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href="/admin/ambassadeurs/ajouter">Changer de membre</Link>
          </section>

          <section className="adm-card" aria-label="Fiche ambassadeur existante">
            <h2>Fiche ambassadeur</h2>
            {existant ? (
              <>
                <p><span className={`adm-pill ${existant.statut === 'actif' ? 'good' : existant.statut === 'refuse' || existant.statut === 'suspendu' ? 'bad' : 'warn'}`}>{STATUT_AMBASSADEUR[existant.statut] ?? existant.statut}</span> depuis le {dateCourte(existant.created_at)}</p>
                <p className="muted">Canal : {existant.reseau_social || '—'}<br />Paiement : {existant.telephone_momo || '—'}<br />Gains : <b>{fcfa(totalGains)}</b></p>
                <p className="muted">Le formulaire met à jour cette fiche (le statut choisi remplace l’actuel, l’historique des gains est conservé).</p>
              </>
            ) : (
              <p className="adm-empty">Aucune fiche : ce membre n’est pas encore ambassadeur. Remplis le formulaire pour l’ajouter.</p>
            )}
          </section>
        </div>
      ) : (
        <section className="adm-card" aria-label="Rechercher un membre">
          <h2>1 · Trouver le membre</h2>
          <form method="get" className="adm-row" style={{ gap: 8 }}>
            <label className="muted" htmlFor="q">Chercher</label>
            <input id="q" name="q" className="adm-input" defaultValue={q} placeholder="Prénom, nom ou ville" />
            <button className="adm-btn ghost" type="submit">Chercher</button>
          </form>
          {q && (
            resultats.length === 0 ? <p className="adm-empty">Aucun membre ne correspond à « {q} ».</p> : (
              <div className="adm-table-wrap">
                <table>
                  <thead><tr><th>Membre</th><th>Ville</th><th>Vérification</th><th>Compte</th><th></th></tr></thead>
                  <tbody>
                    {resultats.map((m) => (
                      <tr key={m.id}>
                        <td><b>{nomDe(m)}</b></td>
                        <td>{m.ville ?? '—'} · {pays(m.phone_country)}</td>
                        <td>{niveauDe(m)}</td>
                        <td><span className={`adm-pill ${m.account_status === 'active' ? 'good' : m.account_status === 'pending' ? 'warn' : 'bad'}`}>{STATUT_COMPTE[m.account_status] ?? m.account_status}</span></td>
                        <td><Link className="adm-btn sm" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href={`/admin/ambassadeurs/ajouter?id=${m.id}`}>Choisir</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
          {!q && <p className="adm-empty">Entre un prénom, un nom ou une ville, puis choisis le membre à ajouter.</p>}
        </section>
      )}

      {membre && (
        <section className="adm-card" aria-label="Formulaire ambassadeur">
          <h2>2 · Informations de l’ambassadeur</h2>
          <form action={ajouter} style={{ display: 'grid', gap: 14 }}>
            <input type="hidden" name="id" value={membre.id} />
            <div className="adm-grid">
              {champ('Pays de résidence / nationalité', (
                <select name="pays" className="adm-select" defaultValue={paysDefaut}>
                  <optgroup label="★">{PAYS_PRIORITAIRES.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}</optgroup>
                  <optgroup label="A–Z">{PAYS_RESTE.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}</optgroup>
                </select>
              ))}
              {champ('Audience estimée', (
                <select name="audience" className="adm-select" defaultValue={existant?.audience ?? AUDIENCES[1]}>
                  {AUDIENCES.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              ))}
              {champ('Plateforme principale', (
                <select name="plateforme" className="adm-select" defaultValue={platAvant}>
                  <option value="">—</option>
                  {PLATEFORMES.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              ))}
              {champ('Lien ou @pseudo du membre *', (
                <input name="reseau" className="adm-input" style={{ width: '100%' }} required maxLength={120} defaultValue={reseauAvant} placeholder="Ex. @fatou_lifestyle ou https://…" />
              ))}
              {champ(`Moyen de paiement ${estCedeao ? '(CEDEAO)' : '(hors CEDEAO · USDT)'}`, (
                <select name="moyen_paiement" className="adm-select" defaultValue={moyenAvant}>
                  <option value="">—</option>
                  <optgroup label="CEDEAO">{PAIEMENTS_CEDEAO.map((x) => <option key={x} value={x}>{x}</option>)}</optgroup>
                  <optgroup label="International">{PAIEMENTS_INTL.map((x) => <option key={x} value={x}>{x}</option>)}</optgroup>
                </select>
              ))}
              {champ('Numéro Mobile Money ou adresse wallet *', (
                <input name="telephone" className="adm-input" style={{ width: '100%' }} required maxLength={80} defaultValue={telAvant} placeholder={estCedeao ? 'Ex. +225 07 00 00 00 00' : 'Adresse USDT (TRC20 / BEP20)'} />
              ), 'Servira à payer ses retraits : vérifie-le avec le membre.')}
              {champ('Note / motivation (optionnel)', (
                <textarea name="motivation" className="adm-input" style={{ width: '100%', height: 84, padding: '10px 12px', resize: 'vertical' }} maxLength={200} defaultValue={existant?.motivation ?? ''} placeholder="Ex. Partenariat convenu sur Instagram, 3 vidéos / semaine…" />
              ))}
            </div>
            <div className="adm-row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button className="adm-btn" name="statut" value="actif">Ajouter et activer tout de suite</button>
              <button className="adm-btn ghost" name="statut" value="en_attente">Ajouter en attente de validation</button>
              <span className="muted">« Actif » : ses filleuls vérifiés lui rapportent 50 FCFA dès maintenant (5 % sur leur 1er abonnement).</span>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
