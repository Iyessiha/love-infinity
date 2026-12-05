import Link from 'next/link';
import { notFound } from 'next/navigation';
import { age as calcAge, dateHeure, nombre, pays, requireAdmin } from '@/lib/admin';
import { DOCS, GENRE_LABEL, KIND_LABEL, NIVEAU_LABEL, RAISONS_PAR_TYPE, type DocType, type Kind } from '@/lib/verification';
import { annulerDemandesVides, mailSelfieNonRecu, refuser, toutValider, valider } from '../actions';
import { avisIA, type AvisIA } from '@/lib/verification-ai';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const LIEN_SECONDES = 600;
const MESSAGES: Record<string, string> = {
  approved: 'Demande validée.',
  rejected: 'Demande refusée.',
  erreur: 'La décision n’a pas pu être enregistrée. Recharge la page et réessaie.',
  sanselement: 'Validation impossible : il n’y a ni fichier ni photo à comparer pour cette demande. Refuse-la avec un motif, ou attends les éléments.',
  mail: 'Mail « vidéo non reçue » envoyé et demande vide annulée : le membre peut recommencer immédiatement.',
  annulee: 'Demande vide annulée : le membre peut recommencer immédiatement.',
  mailerr: 'Le mail n’a pas pu être envoyé. Vérifie la configuration Resend (clé et domaine).',
};
const ORDRE: Kind[] = ['photos', 'selfie', 'document'];
const CONSIGNES: Record<Kind, string[]> = {
  photos: ['Un vrai visage, bien visible', 'Une seule personne par photo', 'Rien de choquant ni de publicitaire'],
  selfie: ['Le visage de la vidéo est celui des photos', 'Le geste demandé est bien réalisé', 'La vidéo est nette et en direct'],
  document: ['Le visage de la pièce est celui des photos', 'Le nom et l’âge correspondent au profil', 'Le document est lisible et non expiré'],
};

export default async function Dossier({ params, searchParams }: { params: Promise<{ userId: string }>; searchParams: Promise<{ m?: string; kind?: string; ia?: string }> }) {
  const { userId } = await params;
  const { m, kind: filtre = '', ia } = await searchParams;
  const { supabase } = await requireAdmin();

  const [{ data: p }, { data: photosPubliees }, { data: demandes }, { count: restants }, { data: photosAttente }] = await Promise.all([
    supabase.from('profiles').select('prenom, nom, birth_date, genre, ville, phone_country, verification_level, created_at').eq('id', userId).maybeSingle(),
    supabase.from('profile_photos').select('path').eq('user_id', userId).order('position'),
    supabase.from('verifications').select('id, kind, doc_type, gesture, created_at').eq('user_id', userId).eq('status', 'pending').order('created_at'),
    supabase.from('verifications').select('user_id', { count: 'exact', head: true }).eq('status', 'pending').neq('user_id', userId),
    supabase.from('photos_en_attente').select('path').eq('user_id', userId).order('created_at'),
  ]);
  const photos = [...(photosPubliees ?? []), ...(photosAttente ?? [])];
  if (!p) notFound();

  if (!demandes || demandes.length === 0) {
    return (
      <>
        <Link href="/admin/verifications" className="muted">← File d’attente</Link>
        <h1>{p.prenom} {p.nom}</h1>
        <div className="adm-ok">Ce dossier est déjà traité. Il n’y a plus de demande en attente pour ce membre.</div>
        <Link href="/admin/verifications" className="adm-btn" style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Retour à la file d’attente</Link>
      </>
    );
  }

  const signer = async (bucket: string, path: string) => (await supabase.storage.from(bucket).createSignedUrl(path, LIEN_SECONDES)).data?.signedUrl;
  const urlsPhotos = (await Promise.all(photos.map((x) => signer('photos', x.path)))).filter(Boolean) as string[];
  const items = await Promise.all(
    [...demandes].sort((a, b) => ORDRE.indexOf(a.kind as Kind) - ORDRE.indexOf(b.kind as Kind)).map(async (d) => {
      const { data: fichiers } = await supabase.from('verification_files').select('side, file_path').eq('verification_id', d.id);
      const fs = (await Promise.all((fichiers ?? []).map(async (f) => ({ side: f.side, url: await signer('verifications', f.file_path) })))).filter((f) => f.url) as { side: string; url: string }[];
      return { d, fichiers: fs };
    }),
  );
  const ans = calcAge(p.birth_date);
  // Avis IA : uniquement sur demande explicite (?ia=1), suggestion seulement.
  const avis: Record<string, AvisIA | null> = {};
  if (ia === '1') {
    await Promise.all(items.map(async ({ d, fichiers }) => {
      const kind = d.kind as Kind;
      const urls = kind === 'photos' ? urlsPhotos : fichiers.filter((f) => f.side !== 'video').map((f) => f.url);
      const a = await avisIA({ prenom: p.prenom ?? '', nom: p.nom ?? '', age: ans }, { kind, urls }, urlsPhotos);
      avis[d.id] = a;
      // On garde l'avis : la file admin peut ainsi trier les dossiers évidents en premier.
      if (a) await supabaseAdmin().from('verifications').update({ avis_ia: a.suggestion, avis_ia_motif: a.motif, avis_ia_le: new Date().toISOString() }).eq('id', d.id);
    }));
  }
  const attente =Math.round((Date.now() - new Date(demandes[0].created_at).getTime()) / 3600000);

  return (
    <>
      <div className="adm-row">
        <Link href={`/admin/verifications${filtre ? `?kind=${filtre}` : ''}`} className="muted">← File d’attente</Link>
        <div className="adm-sp" />
        <span className="muted">{nombre(restants)} autre(s) dossier(s) en attente</span>
      </div>
      {m && MESSAGES[m] && <div className={m === 'erreur' || m === 'mailerr' || m === 'sanselement' ? 'adm-alert' : 'adm-ok'} role="status">{MESSAGES[m]}</div>}

      <header className="adm-card adm-fiche">
        <div className="adm-row">
          <h1 style={{ margin: 0 }}>{p.prenom} {p.nom}</h1>
          <span className={`adm-pill ${attente >= 48 ? 'bad' : attente >= 24 ? 'warn' : ''}`}>Attend depuis {attente < 1 ? 'moins d’1 h' : attente < 48 ? `${attente} h` : `${Math.floor(attente / 24)} jours`}</span>
          <div className="adm-sp" />
          <form action={mailSelfieNonRecu}>
            <input type="hidden" name="userId" value={userId} />
            <button className="adm-btn" type="submit" style={{ background: '#fff', color: '#4A0E2E', border: '1px solid #4A0E2E' }}>Mail « vidéo non reçue » + annuler la demande vide</button>
          </form>
          {ia !== '1' && (
            <Link href={`/admin/verifications/${userId}?ia=1${filtre ? `&kind=${filtre}` : ''}`} className="adm-btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', background: '#fff', color: '#4A0E2E', border: '1px solid #4A0E2E' }}>Demander l’avis de l’IA</Link>
          )}
          {items.length > 1 && (
            <form action={toutValider}>
              <input type="hidden" name="userId" value={userId} />
              <input type="hidden" name="filtre" value={filtre} />
              <button className="adm-btn" type="submit">Tout valider ({items.length})</button>
            </form>
          )}
        </div>
        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '10px 20px', margin: 0 }}>
          {[
            ['Âge', ans !== null ? `${ans} ans` : '—'],
            ['Genre', GENRE_LABEL[p.genre ?? ''] ?? '—'],
            ['Ville', p.ville ?? '—'],
            ['Pays du numéro', pays(p.phone_country)],
            ['Niveau actuel', `${p.verification_level} · ${NIVEAU_LABEL[p.verification_level]}`],
            ['Inscrit le', dateHeure(p.created_at)],
          ].map(([t, v]) => (
            <div key={t}><dt className="muted">{t}</dt><dd style={{ margin: 0, fontWeight: 700 }}>{v}</dd></div>
          ))}
        </dl>
      </header>

      <section className="adm-card" aria-labelledby="h-ph">
        <h2 id="h-ph">Photos du profil (référence)</h2>
        {urlsPhotos.length === 0 ? <p className="adm-empty">Aucune photo.</p> : (
          <div className="adm-photos">
            {urlsPhotos.map((u) => (
              <a key={u} href={u} target="_blank" rel="noopener noreferrer" aria-label="Agrandir la photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="Photo de profil" style={{ height: 240 }} />
              </a>
            ))}
          </div>
        )}
        <p className="note">Clique sur une image pour l’agrandir. Les images restent visibles {LIEN_SECONDES / 60} minutes.</p>
      </section>

      {items.map(({ d, fichiers }) => {
        const kind = d.kind as Kind;
        return (
          <section key={d.id} className="adm-card adm-fiche" aria-labelledby={`h-${d.id}`}>
            <div className="adm-row">
              <h2 id={`h-${d.id}`} style={{ margin: 0 }}>{KIND_LABEL[kind]}{kind === 'document' && d.doc_type ? ` : ${DOCS[d.doc_type as DocType]?.label ?? d.doc_type}` : ''}</h2>
              <div className="adm-sp" />
              <span className="muted">Envoyé le {dateHeure(d.created_at)}</span>
            </div>

            {ia === '1' && (
              avis[d.id]
                ? <div className="adm-alert" role="note">Suggestion IA (à confirmer) : <b>{avis[d.id]!.suggestion === 'valider' ? 'valider' : avis[d.id]!.suggestion === 'refuser' ? 'refuser' : 'vérifier à la main'}</b>. {avis[d.id]!.motif}</div>
                : <div className="adm-alert">L’avis IA n’est pas disponible pour cette demande. Décide à la main.</div>
            )}
            {d.gesture && <div className="adm-alert">Geste demandé au membre : <b>{d.gesture}</b></div>}
            {kind === 'document' && <div className="adm-alert">À comparer avec le document : <b>{p.prenom} {p.nom}</b>, {ans !== null ? `${ans} ans` : 'âge inconnu'}.</div>}

            {kind !== 'photos' && fichiers.length === 0 && (
              <div className="adm-alert" role="alert">
                Aucun fichier n’a été reçu pour cette demande (envoi interrompu côté membre). Deux options : « Refuser » avec le motif « Vidéo non reçue » (le membre reçoit un mail et peut recommencer), ou simplement annuler la demande vide ci-dessous.
                <form action={annulerDemandesVides} style={{ marginTop: 8 }}>
                  <input type="hidden" name="userId" value={userId} />
                  <input type="hidden" name="kind" value={kind} />
                  <button className="adm-btn ghost sm" type="submit">Annuler cette demande vide</button>
                </form>
              </div>
            )}

            {fichiers.length > 0 && (
              <div className="adm-photos">
                {fichiers.map((f) => f.side === 'video'
                  ? <video key={f.url} src={f.url} controls playsInline style={{ height: 320 }} />
                  : (
                    <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer" aria-label={`Agrandir ${f.side === 'front' ? 'le recto' : 'le verso'}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.url} alt={f.side === 'front' ? 'Recto' : 'Verso'} style={{ height: 300 }} />
                    </a>
                  ))}
              </div>
            )}

            <ul className="muted" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7 }}>
              {CONSIGNES[kind].map((c) => <li key={c}>{c}</li>)}
            </ul>

            <form action={valider} className="adm-row">
              <input type="hidden" name="id" value={d.id} />
              <input type="hidden" name="userId" value={userId} />
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="filtre" value={filtre} />
              <button className="adm-btn" formAction={valider}>Valider</button>
              <div className="adm-sp" />
              <label className="muted" htmlFor={`r-${d.id}`}>Si refus, motif</label>
              <select id={`r-${d.id}`} className="adm-select" name="raison" defaultValue={RAISONS_PAR_TYPE[kind][0]}>
                {RAISONS_PAR_TYPE[kind].map((r) => <option key={r}>{r}</option>)}
              </select>
              <button className="adm-btn danger" formAction={refuser}>Refuser</button>
            </form>
          </section>
        );
      })}
      <p className="note">Après ta décision, le dossier suivant s’ouvre automatiquement. Les fichiers envoyés par le membre sont supprimés dès que tu décides.</p>
    </>
  );
}
