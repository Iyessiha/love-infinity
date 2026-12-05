import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { urlsPhotos } from '@/lib/photos';
import { age, dateCourte, dateHeure, fcfa, MOTIFS_SIGNALEMENT, pays, requireAdmin, STATUT_COMPTE, STATUT_PAIEMENT } from '@/lib/admin';
import { GENRE_LABEL, NIVEAU_LABEL } from '@/lib/verification';
import { STATUT_AMBASSADEUR } from '@/lib/ambassadeur';
import { Avatar, NiveauPoints, fmtNombre } from '@/components/admin/Charts';

export const dynamic = 'force-dynamic';

async function changer(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id'));
  const statut = String(formData.get('statut'));
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('changer_statut_membre', { p_id: id, p_statut: statut });
  revalidatePath('/admin', 'layout');
  redirect(`/admin/membres/${id}?m=${error ? 'erreur' : statut}`);
}

async function exigerId(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id'));
  const exiger = String(formData.get('exiger')) === '1';
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('exiger_id', { p_id: id, p_exiger: exiger });
  revalidatePath('/admin', 'layout');
  redirect(`/admin/membres/${id}?m=${error ? 'erreur' : exiger ? 'id_exigee' : 'id_retiree'}`);
}

type FicheAmbassadeur = { statut: string; reseau_social: string; telephone_momo: string; created_at: string };

const MESSAGES: Record<string, string> = {
  active: 'Compte réactivé.', suspended: 'Compte suspendu.', banned: 'Compte banni.',
  id_exigee: 'Pièce d’identité exigée : le compte repasse en attente tant qu’elle n’est pas validée.',
  id_retiree: 'Exigence retirée : le compte est réactivé si les conditions sont réunies.',
  erreur: 'Action impossible (compte administrateur ou sans numéro).',
};

export default async function FicheMembre({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const { id } = await params;
  const { m } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireAdmin();
  const db = supabaseAdmin();
  const [{ data: p }, { data: photos }, { data: abo }, { data: paiements }, { data: recus }, { count: nbFaits }, { data: verifs }, { count: matchs }, { count: nbMsgs }] = await Promise.all([
    db.from('profiles').select('prenom,nom,birth_date,genre,recherche,ville,bio,profession,taille_cm,etudes,situation_pro,langues,intention,interets,phone_country,verification_level,account_status,created_at,theme,en_pause').eq('id', id).maybeSingle(),
    db.from('profile_photos').select('path').eq('user_id', id).order('position'),
    db.from('subscriptions').select('plan,expires_at').eq('user_id', id).maybeSingle(),
    db.from('paiements').select('plan,montant_xof,statut,cree_le,mois').eq('user_id', id).order('cree_le', { ascending: false }).limit(10),
    db.from('reports').select('id,reason,status,created_at').eq('reported_id', id).order('created_at', { ascending: false }).limit(20),
    db.from('reports').select('id', { count: 'exact', head: true }).eq('reporter_id', id),
    db.from('verifications').select('kind,status,created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(10),
    db.from('matches').select('id', { count: 'exact', head: true }).or(`user_a.eq.${id},user_b.eq.${id}`),
    db.from('messages').select('id', { count: 'exact', head: true }).eq('sender_id', id),
  ]);
  if (!p) notFound();
  const { data: admin } = await db.from('admins').select('user_id').eq('user_id', id).maybeSingle();
  let extraMembre: { origine_pays?: string | null; sejour_pays?: string | null; sejour_ville?: string | null; sejour_fin?: string | null; vocal_path?: string | null; vocal_ms?: number | null; id_requis?: boolean; certifie_le?: string | null } | null = null;
  let parrainValides = 0;
  let parrainTotal = 0;
  try {
    const [{ data: ex }, { data: pars }] = await Promise.all([
      db.from('profiles').select('origine_pays,sejour_pays,sejour_ville,sejour_fin,vocal_path,vocal_ms,id_requis,certifie_le').eq('id', id).maybeSingle(),
      db.from('parrainages').select('recompense_le').eq('parrain_id', id),
    ]);
    extraMembre = ex;
    parrainTotal = (pars ?? []).length;
    parrainValides = (pars ?? []).filter((x) => Boolean(x.recompense_le)).length;
  } catch { /* 0050 non encore appliquée */ }
  // Programme ambassadeur : fiche éventuelle + total des gains (pour décider d'un ajout manuel).
  let ambassadeur: FicheAmbassadeur | null = null;
  let gainsAmbassadeur = 0;
  try {
    const [{ data: amb }, { data: gains }] = await Promise.all([
      db.from('ambassadeurs').select('statut,reseau_social,telephone_momo,created_at').eq('user_id', id).maybeSingle(),
      db.from('ambassadeur_gains').select('montant_xof').eq('ambassadeur_id', id),
    ]);
    ambassadeur = amb ?? null;
    gainsAmbassadeur = (gains ?? []).reduce((s, g) => s + Number(g.montant_xof), 0);
  } catch { /* 0051 non encore appliquée */ }
  const urls = await urlsPhotos(db, (photos ?? []).map((x) => x.path));
  const premium = abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date();
  const abonne = abo && new Date(abo.expires_at) > new Date();
  const classe = p.account_status === 'active' ? 'good' : p.account_status === 'pending' ? 'warn' : 'bad';

  return (
    <>
      <Link href="/admin/membres" className="muted">← Membres</Link>
      <header className="adm-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
          <Avatar prenom={p.prenom} nom={p.nom} />
          <div style={{ minWidth: 0 }}>
            <p className="adm-sur">Fiche membre</p>
            <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {p.prenom ?? '—'} {p.nom}
              <span className={`adm-pill ${classe}`}>{STATUT_COMPTE[p.account_status] ?? p.account_status}</span>
              <NiveauPoints niveau={p.verification_level} label={`Niveau ${p.verification_level} : ${NIVEAU_LABEL[p.verification_level]}`} />
            </h1>
            <p className="lede">{age(p.birth_date) ?? '—'} ans · {GENRE_LABEL[p.genre ?? ''] ?? '—'} · {p.ville ?? '—'} · {pays(p.phone_country)} · inscrit le {dateCourte(p.created_at)} · <b>Niveau {p.verification_level}</b> ({NIVEAU_LABEL[p.verification_level]}). Ni l’email ni le téléphone ne sont affichés.</p>
          </div>
        </div>
        {!admin && (
          <div className="adm-hero-actions">
            <form action={changer} className="adm-row" style={{ gap: 6 }}>
              <input type="hidden" name="id" value={id} />
              {p.account_status === 'active' || p.account_status === 'pending'
                ? <><button className="adm-btn ghost" name="statut" value="suspended">Suspendre</button><button className="adm-btn danger" name="statut" value="banned">Bannir</button></>
                : <button className="adm-btn" name="statut" value="active">Réactiver</button>}
            </form>
          </div>
        )}
        <nav className="adm-ancres" aria-label="Sections de la fiche">
          {[['photos', 'Photos'], ['profil', 'Profil'], ['abonnement', 'Abonnement'], ['activite', 'Activité'], ['verifications', 'Vérifications'], ['ambassadeur', 'Ambassadeur']].map(([h, l]) => <a key={h} href={`#${h}`}>{l}</a>)}
        </nav>
      </header>
      {m && MESSAGES[m] && <div className={m === 'erreur' ? 'adm-alert' : 'adm-ok'} role="status">{MESSAGES[m]}</div>}

      <section className="adm-minis" id="activite" aria-label="Activité en chiffres">
        <div><small>Photos</small><b>{fmtNombre((photos ?? []).length)}</b><span>publiées</span></div>
        <div><small>Matchs</small><b>{fmtNombre(matchs ?? 0)}</b><span>conversations possibles</span></div>
        <div><small>Messages</small><b>{fmtNombre(nbMsgs ?? 0)}</b><span>envoyés</span></div>
        <div><small>Signalements reçus</small><b>{fmtNombre((recus ?? []).length)}</b><span>{nbFaits ?? 0} fait(s) par lui</span></div>
        <div><small>Parrainages</small><b>{fmtNombre(parrainValides)}</b><span>validé(s) sur {fmtNombre(parrainTotal)}</span></div>
        <div><small>Paiements</small><b>{fmtNombre((paiements ?? []).length)}</b><span>{abonne ? <>abonné jusqu’au {dateCourte(abo!.expires_at)}</> : 'sans abonnement actif'}</span></div>
      </section>

      <section className="adm-card" id="photos" aria-label="Photos">
        <h2>Photos ({(photos ?? []).length})</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(photos ?? []).length === 0 && <p className="adm-empty">Aucune photo.</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {(photos ?? []).map((x) => urls.get(x.path) && <img key={x.path} src={urls.get(x.path)} alt="" style={{ width: 110, height: 140, objectFit: 'cover', borderRadius: 10 }} />)}
        </div>
      </section>

      <div className="adm-grid">
        <section className="adm-card" id="profil" aria-label="Profil">
          <h2>Profil</h2>
          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px' }}>
            <dt className="muted">Vérification</dt><dd style={{ margin: 0 }}>Niveau {p.verification_level} · {NIVEAU_LABEL[p.verification_level]}{extraMembre?.certifie_le ? ` · certifié le ${dateCourte(extraMembre.certifie_le)}` : ''}{extraMembre?.id_requis ? ' · pièce d’identité exigée' : ''}</dd>
            <dt className="muted">Profession</dt><dd style={{ margin: 0 }}>{p.profession ?? '—'}</dd>
            <dt className="muted">Situation pro</dt><dd style={{ margin: 0 }}>{p.situation_pro ?? '—'}</dd>
            <dt className="muted">Intention</dt><dd style={{ margin: 0 }}>{p.intention ?? '—'}</dd>
            <dt className="muted">Centres d’intérêt</dt><dd style={{ margin: 0 }}>{(p.interets ?? []).join(', ') || '—'}</dd>
            <dt className="muted">Thème</dt><dd style={{ margin: 0 }}>{p.theme ?? 'classique'}{p.en_pause ? ' · en pause' : ''}</dd>
            <dt className="muted">Activité</dt><dd style={{ margin: 0 }}>{matchs ?? 0} match(s) · {nbMsgs ?? 0} message(s) envoyé(s)</dd>
            {extraMembre?.origine_pays && <><dt className="muted">Origines</dt><dd style={{ margin: 0 }}>{pays(extraMembre.origine_pays)}</dd></>}
            {extraMembre?.sejour_pays && <><dt className="muted">Prochain séjour</dt><dd style={{ margin: 0 }}>{extraMembre.sejour_ville ? `${extraMembre.sejour_ville}, ` : ''}{pays(extraMembre.sejour_pays)}{extraMembre.sejour_fin ? ` (jusqu’au ${dateCourte(extraMembre.sejour_fin)})` : ''}</dd></>}
            <dt className="muted">Intro vocale</dt><dd style={{ margin: 0 }}>{extraMembre?.vocal_path ? `Oui (${Math.round((extraMembre.vocal_ms ?? 0) / 1000)} s)` : 'Non'}</dd>
            <dt className="muted">Parrainages</dt><dd style={{ margin: 0 }}>{parrainValides} validé(s) / {parrainTotal} total</dd>
          </dl>
          {p.bio && <blockquote style={{ margin: '10px 0 0', padding: '10px 14px', background: '#FBF6EE', borderLeft: '3px solid #E8873A', borderRadius: 8 }}>{p.bio}</blockquote>}
        </section>

        <section className="adm-card" id="abonnement" aria-label="Abonnement">
          <h2>Abonnement</h2>
          <p>{abonne ? <><span className="adm-pill good">{premium ? 'Premium' : 'Essentiel'}</span> jusqu’au {dateCourte(abo!.expires_at)}</> : 'Aucun abonnement actif.'}</p>
          <h3>Paiements</h3>
          {(paiements ?? []).length === 0 ? <p className="adm-empty">Aucun paiement.</p> : (
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {(paiements ?? []).map((x, i) => <li key={i}>{dateCourte(x.cree_le)} · {x.plan} {x.mois ? `${x.mois} mois` : ''} · {fcfa(x.montant_xof)} · {STATUT_PAIEMENT[x.statut] ?? x.statut}</li>)}
            </ul>
          )}
        </section>
      </div>

      <div className="adm-grid">
        <section className="adm-card" aria-label="Signalements">
          <h2>Signalements reçus ({(recus ?? []).length})</h2>
          {(recus ?? []).length === 0 ? <p className="adm-empty">Aucun.</p> : (
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {(recus ?? []).map((r) => <li key={r.id}>{dateCourte(r.created_at)} · {MOTIFS_SIGNALEMENT[r.reason] ?? r.reason} · {r.status === 'open' ? <Link href={`/admin/signalements/${r.id}`}>à traiter</Link> : 'traité'}</li>)}
            </ul>
          )}
          <p className="muted">Signalements faits par ce membre : {nbFaits ?? 0}</p>
        </section>
        <section className="adm-card" id="verifications" aria-label="Vérifications">
          <h2>Vérifications</h2>
          {(verifs ?? []).length === 0 ? <p className="adm-empty">Aucune demande.</p> : (
            <ul style={{ margin: 0, paddingLeft: 18 }}>{(verifs ?? []).map((v, i) => <li key={i}>{dateHeure(v.created_at)} · {v.kind} · {v.status}</li>)}</ul>
          )}
        </section>

        <section className="adm-card" id="ambassadeur" aria-label="Ambassadeur">
          <h2>Programme ambassadeur</h2>
          {ambassadeur ? (
            <>
              <p><span className={`adm-pill ${ambassadeur.statut === 'actif' ? 'good' : ambassadeur.statut === 'en_attente' ? 'warn' : 'bad'}`}>{STATUT_AMBASSADEUR[ambassadeur.statut] ?? ambassadeur.statut}</span> depuis le {dateCourte(ambassadeur.created_at)} · Gains : <b>{fcfa(gainsAmbassadeur)}</b></p>
              <p className="muted">Canal : {ambassadeur.reseau_social || '—'} · Paiement : {ambassadeur.telephone_momo || '—'}</p>
              <Link className="adm-btn ghost sm" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href={`/admin/ambassadeurs/ajouter?id=${id}`}>Modifier sa fiche</Link>
              {' '}
              <Link className="adm-btn ghost sm" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href="/admin/ambassadeurs">Activer / suspendre</Link>
            </>
          ) : admin ? (
            <p className="adm-empty">Compte administrateur.</p>
          ) : (
            <>
              <p className="muted">Ce membre n’est pas ambassadeur. Tu peux l’inscrire directement (partenariat convenu hors application) : 50 FCFA par inscription vérifiée + 5 % sur le 1er abonnement de ses filleuls.</p>
              <Link className="adm-btn sm" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href={`/admin/ambassadeurs/ajouter?id=${id}`}>+ Ajouter comme ambassadeur</Link>
            </>
          )}
        </section>
      </div>

      {admin ? <p className="muted">Compte administrateur : aucune action possible ici.</p> : (
        <>
          {p.verification_level < 3 && (
            <form action={exigerId} className="adm-row">
              <input type="hidden" name="id" value={id} />
              {extraMembre?.id_requis
                ? <button className="adm-btn ghost" name="exiger" value="0">Ne plus exiger la pièce d’identité</button>
                : <button className="adm-btn ghost" name="exiger" value="1">Exiger la pièce d’identité (compte restreint)</button>}
              <span className="muted">Profil douteux : le membre passe « en attente » (invisible, sans découverte ni messages) jusqu’à validation de sa pièce.</span>
            </form>
          )}
        </>
      )}
    </>
  );
}
